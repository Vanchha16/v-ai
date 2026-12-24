"""The only file that talks to MetaTrader 5. Every order passes through the demo lock here."""
from dataclasses import dataclass

from .strategy import Bar

MAGIC = 26122401  # marks the robot's own trades, so it never touches yours
DEVIATION = 20    # most price slip allowed, in points


class BrokerError(Exception):
    """Something went wrong; trying again later is fine."""


class NotDemoError(Exception):
    """The account is not a demo account. Never retried."""


@dataclass(frozen=True)
class Position:
    ticket: int
    symbol: str
    side: int
    lots: float
    stop: float
    mine: bool


@dataclass(frozen=True)
class Quote:
    bid: float
    ask: float
    time: int


class Broker:
    def __init__(self, mt5):
        self.mt5 = mt5

    def connect(self):
        if not self.mt5.initialize():
            raise BrokerError(f"Cannot open MetaTrader 5: {self.mt5.last_error()}. Open it and log in to your demo account.")
        self.account()

    def account(self):
        """Account details. Raises unless MetaTrader says this is a demo account."""
        a = self.mt5.account_info()
        if a is None:
            raise BrokerError("MetaTrader 5 is not logged in to an account.")
        if a.trade_mode != self.mt5.ACCOUNT_TRADE_MODE_DEMO:
            raise NotDemoError("This is NOT a demo account. The robot will not trade. Log in to a demo account.")
        return a

    def trading_allowed(self) -> bool:
        t = self.mt5.terminal_info()
        return bool(t and t.connected and t.trade_allowed and self.account().trade_allowed)

    def symbol(self, name: str):
        if not self.mt5.symbol_select(name, True):
            alike = [s.name for s in self.mt5.symbols_get(f"*{name[:6]}*") or ()][:5]
            raise BrokerError(f"Your broker has no \"{name}\"." + (f" Did you mean: {', '.join(alike)}?" if alike else ""))
        info = self.mt5.symbol_info(name)
        if info is None:
            raise BrokerError(f"No details for {name}.")
        return info

    def quote(self, name: str) -> Quote:
        t = self.mt5.symbol_info_tick(name)
        if t is None or t.bid <= 0 or t.ask <= 0:
            raise BrokerError(f"No price for {name}.")
        return Quote(t.bid, t.ask, t.time)

    def bars(self, name: str, timeframe: str, count: int) -> list[Bar]:
        """Finished candles only: position 0 is still moving, so start at 1."""
        rows = self.mt5.copy_rates_from_pos(name, getattr(self.mt5, f"TIMEFRAME_{timeframe}"), 1, count)
        if rows is None:
            raise BrokerError(f"No candles for {name}: {self.mt5.last_error()}")
        return [Bar(int(r["time"]), float(r["high"]), float(r["low"]), float(r["close"])) for r in rows]

    def positions(self) -> list[Position]:
        found = self.mt5.positions_get()
        if found is None:
            raise BrokerError(f"Cannot read open trades: {self.mt5.last_error()}")
        return [
            Position(p.ticket, p.symbol, 1 if p.type == self.mt5.POSITION_TYPE_BUY else -1, p.volume, p.sl, p.magic == MAGIC)
            for p in found
        ]

    def loss_per_lot(self, name: str, side: int, price: float, stop: float) -> float:
        kind = self.mt5.ORDER_TYPE_BUY if side > 0 else self.mt5.ORDER_TYPE_SELL
        profit = self.mt5.order_calc_profit(kind, name, 1.0, price, stop)
        if profit is None:
            raise BrokerError(f"Cannot work out the risk for {name}.")
        return -profit

    def open(self, name: str, side: int, lots: float, stop: float) -> str:
        """Opens a trade that already has its stop loss. Never tried twice."""
        q = self.quote(name)
        request = self._deal(name, side, lots, q)
        request["sl"] = stop
        check = self.mt5.order_check(request)
        if check is None or check.retcode != 0:
            raise BrokerError(f"Order for {name} refused: {check.comment if check else self.mt5.last_error()}")
        return self._send(request)

    def close(self, p: Position) -> str:
        request = self._deal(p.symbol, -p.side, p.lots, self.quote(p.symbol))
        request["position"] = p.ticket
        return self._send(request)

    def _deal(self, name: str, side: int, lots: float, q: Quote) -> dict:
        m = self.mt5
        modes = self.symbol(name).filling_mode  # 1: all or nothing, 2: take what is available
        filling = m.ORDER_FILLING_FOK if modes & 1 else m.ORDER_FILLING_IOC if modes & 2 else m.ORDER_FILLING_RETURN
        return {
            "action": m.TRADE_ACTION_DEAL, "symbol": name, "volume": lots,
            "type": m.ORDER_TYPE_BUY if side > 0 else m.ORDER_TYPE_SELL,
            "price": q.ask if side > 0 else q.bid, "deviation": DEVIATION, "magic": MAGIC,
            "comment": "demo robot", "type_time": m.ORDER_TIME_GTC, "type_filling": filling,
        }

    def _send(self, request: dict) -> str:
        self.account()  # the demo lock, checked again right before every order
        result = self.mt5.order_send(request)
        done = (self.mt5.TRADE_RETCODE_DONE, self.mt5.TRADE_RETCODE_DONE_PARTIAL, self.mt5.TRADE_RETCODE_PLACED)
        if result is None or result.retcode not in done:
            raise BrokerError(f"Order for {request['symbol']} failed: {result.comment if result else self.mt5.last_error()}")
        return f"{result.volume} lots at {result.price}"
