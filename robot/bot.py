"""Puts the pieces together: look at new candles, apply the rules, keep a diary."""
import csv
import json
import os
from dataclasses import asdict
from datetime import datetime
from pathlib import Path

from .broker import Broker, BrokerError, Position
from .config import Config
from .risk import Limits, lot_size
from .strategy import bars_needed, read_signal

FRESH_SECONDS = 600  # act only in the first 10 minutes after a candle closes, never on an old signal


class Bot:
    def __init__(self, broker: Broker, config: Config, folder: Path):
        self.broker, self.config, self.folder = broker, config, folder
        folder.mkdir(parents=True, exist_ok=True)
        self.login = broker.account().login
        self.state_file = folder / f"state-{self.login}.json"
        self.limits = Limits()
        self.last_bar: dict[str, int] = {}
        self.said: dict[str, str] = {}
        if self.state_file.exists():
            saved = json.loads(self.state_file.read_text(encoding="utf-8"))
            self.limits, self.last_bar = Limits(**saved["limits"]), saved["last_bar"]

    def save(self):
        part = self.state_file.with_suffix(".tmp")
        part.write_text(json.dumps({"limits": asdict(self.limits), "last_bar": self.last_bar}), encoding="utf-8")
        os.replace(part, self.state_file)

    def note(self, event: str, symbol: str = "", detail: str = ""):
        now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        print(f"{now}  {event:<8} {symbol:<8} {detail}", flush=True)
        path = self.folder / "diary.csv"
        try:
            new = not path.exists()
            with path.open("a", newline="", encoding="utf-8") as f:
                w = csv.writer(f)
                if new:
                    w.writerow(["time", "event", "symbol", "detail"])
                w.writerow([now, event, symbol, detail])
        except OSError:
            # Excel locks an open file. Losing a diary line is better than stopping the robot.
            print("  (this line is not in diary.csv: is the file open in Excel?)", flush=True)

    def note_once(self, key: str, event: str, symbol: str, detail: str):
        """The same problem every few seconds is written only once."""
        if self.said.get(key) != detail:
            self.said[key] = detail
            self.note(event, symbol, detail)

    def step(self):
        """One look at the market. Called every few seconds."""
        account = self.broker.account()
        if account.login != self.login:
            raise SystemExit("The MetaTrader account changed. Start the robot again.")
        quotes = {}
        for s in self.config.symbols:
            try:
                self.broker.symbol(s)
                quotes[s] = self.broker.quote(s)
            except BrokerError as e:
                self.note_once(f"quote:{s}", "ERROR", s, str(e))
        if not quotes:
            return
        day = max(q.time for q in quotes.values()) // 86400
        before = asdict(self.limits)
        blocked = self.limits.update(account.equity, day, self.config.daily_loss_percent, self.config.total_loss_percent)
        if asdict(self.limits) != before:
            self.save()
        if blocked:
            self.note_once("limit", "STOPPED", "", blocked)
            self.close_mine("loss limit")
            return
        self.said.pop("limit", None)
        self.protect()
        for s in quotes:
            try:
                self.look(s, quotes[s].time)
                self.said.pop(f"look:{s}", None)
            except BrokerError as e:
                self.note_once(f"look:{s}", "ERROR", s, str(e))

    def mine(self) -> list[Position]:
        return [p for p in self.broker.positions() if p.mine]

    def protect(self):
        """A robot trade must always have a stop loss at the broker. If one does not, close it."""
        for p in self.mine():
            if p.stop <= 0:
                self.close(p, "it has no stop loss")

    def look(self, symbol: str, now: int):
        c = self.config
        bars = self.broker.bars(symbol, c.timeframe, bars_needed(c.slow, c.atr))
        signal = read_signal(bars, c.fast, c.slow, c.atr, c.stop_atr)
        if signal is None:
            self.note_once(f"history:{symbol}", "WAIT", symbol, "not enough price history yet")
            return
        positions = self.broker.positions()
        for p in positions:
            if p.mine and p.symbol == symbol and signal.trend == -p.side:
                self.close(p, "the trend changed")
        if self.last_bar.get(symbol, 0) >= bars[-1].time:
            return
        # Remember the candle before ordering: after a crash or lost reply, never send it twice.
        self.last_bar[symbol] = bars[-1].time
        self.save()
        if signal.entry == 0 or not 0 <= now - (bars[-1].time + c.bar_seconds) <= FRESH_SECONDS:
            return
        self.enter(symbol, signal.entry, signal.stop_distance)

    def enter(self, symbol: str, side: int, distance: float):
        c, name = self.config, "BUY" if side > 0 else "SELL"
        positions = self.broker.positions()
        if any(p.symbol == symbol for p in positions):
            return self.note("SKIP", symbol, f"{name}: there is already a trade on it")
        if sum(p.mine for p in positions) >= c.max_positions:
            return self.note("SKIP", symbol, f"{name}: the most open trades is {c.max_positions}")
        if not self.broker.trading_allowed():
            return self.note("SKIP", symbol, f"{name}: turn on \"Algo Trading\" in MetaTrader 5")
        info, q = self.broker.symbol(symbol), self.broker.quote(symbol)
        if distance <= 0 or (q.ask - q.bid) > distance * c.max_spread_percent / 100:
            return self.note("SKIP", symbol, f"{name}: the spread is too high")
        if distance <= info.trade_stops_level * info.point:
            return self.note("SKIP", symbol, f"{name}: the stop loss is too close for this broker")
        price = q.ask if side > 0 else q.bid
        stop = round(price - side * distance, info.digits)
        loss = self.broker.loss_per_lot(symbol, side, price, stop)
        lots = lot_size(self.broker.account().equity, c.risk_percent, loss, info.volume_min, info.volume_max, info.volume_step)
        if lots == 0:
            return self.note("SKIP", symbol, f"{name}: even the smallest trade risks more than {c.risk_percent}%")
        self.note(name, symbol, f"{self.broker.open(symbol, side, lots, stop)}, stop loss {stop}, planned risk {loss * lots:.2f}")

    def close(self, p: Position, why: str):
        self.note("CLOSE", p.symbol, f"{self.broker.close(p)}, because {why}")

    def close_mine(self, why: str) -> int:
        """Closes the robot's own trades. Returns how many are still open."""
        for p in self.mine():
            try:
                self.close(p, why)
            except BrokerError as e:
                self.note_once(f"close:{p.ticket}", "ERROR", p.symbol, str(e))
        return len(self.mine())
