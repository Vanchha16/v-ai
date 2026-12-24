import tomllib
from pathlib import Path
from types import SimpleNamespace as NS

import pytest
from fake_mt5 import FakeMT5

from robot.bot import Bot
from robot.broker import MAGIC, Broker, BrokerError, NotDemoError
from robot.config import ConfigError, load, parse
from robot.risk import Limits, lot_size
from robot.strategy import Bar, bars_needed, read_signal

ROOT = Path(__file__).parent.parent
RAW = {
    "symbols": ["EURUSD"], "timeframe": "H1",
    "strategy": {"fast": 3, "slow": 10, "atr": 5, "stop_atr": 2.0},
    "risk": {"risk_percent": 0.5, "max_positions": 2, "daily_loss_percent": 2.0, "total_loss_percent": 10.0, "max_spread_percent": 10.0},
}
CONFIG = parse(RAW)
DOWN = [1.2 - i * 0.0005 for i in range(60)]
UP = [DOWN[-1] + i * 0.002 for i in range(1, 30)]


def crossing():
    """The pretend market, stopped on the exact candle where the averages cross upwards."""
    closes = DOWN + UP + [UP[-1] - i * 0.003 for i in range(1, 40)]
    for end in range(61, len(closes)):
        bars = [Bar(i * 3600, c + 0.0005, c - 0.0005, c) for i, c in enumerate(closes[:end])][-bars_needed(10, 5):]
        if read_signal(bars, 3, 10, 5, 2.0).entry == 1:
            m = FakeMT5(closes)
            m.end = end
            return m
    raise AssertionError("no cross")


@pytest.fixture
def market():
    return crossing()


def bot_for(m, tmp_path, config=CONFIG):
    b = Broker(m)
    b.connect()
    return Bot(b, config, tmp_path)


# --- demo lock ---

@pytest.mark.parametrize("mode", [1, 2])
def test_refuses_an_account_that_is_not_demo(market, mode):
    market.acc.trade_mode = mode
    with pytest.raises(NotDemoError):
        Broker(market).connect()


def test_sends_nothing_if_the_account_becomes_real_while_running(market, tmp_path):
    bot = bot_for(market, tmp_path)
    bot.step()
    sent = len(market.sent)
    market.acc.trade_mode = 2
    with pytest.raises(NotDemoError):
        bot.step()
    with pytest.raises(NotDemoError):
        bot.broker.open("EURUSD", 1, 0.01, 1.0)
    with pytest.raises(NotDemoError):
        bot.broker.close(bot.mine()[0])
    assert len(market.sent) == sent


# --- trading ---

def test_buys_once_with_a_stop_and_the_right_size(market, tmp_path):
    bot = bot_for(market, tmp_path)
    for _ in range(3):
        bot.step()
    assert len(market.sent) == 1
    r = market.sent[0]
    assert r["type"] == market.ORDER_TYPE_BUY and r["magic"] == MAGIC and r["sl"] < r["price"]
    risk = (r["price"] - r["sl"]) * 100_000 * r["volume"]
    assert 40 < risk <= 50  # 0.5% of 10,000, rounded down


def test_closes_when_the_trend_turns(market, tmp_path):
    bot = bot_for(market, tmp_path)
    while market.end < len(market.closes):
        bot.step()
        market.end += 1
    kinds = [("close" if "position" in r else "open", r["type"]) for r in market.sent]
    assert kinds[:2] == [("open", 0), ("close", 1)]
    assert kinds[2] == ("open", 1)  # and then sells, following the new trend


def test_a_restart_does_not_repeat_a_trade(market, tmp_path):
    bot_for(market, tmp_path).step()
    market.open_positions = []  # as if the stop loss was hit
    bot_for(market, tmp_path).step()
    assert len(market.sent) == 1


def test_a_lost_reply_is_not_sent_again(market, tmp_path):
    market.reply = "lost"
    bot = bot_for(market, tmp_path)
    for _ in range(3):
        bot.step()
    assert len(market.sent) == 1


def test_ignores_an_old_signal(market, tmp_path):
    market.late = 1200
    bot_for(market, tmp_path).step()
    assert market.sent == []


@pytest.mark.parametrize("change", [
    lambda m: setattr(m, "spread", 0.002),
    lambda m: setattr(m.term, "trade_allowed", False),
    lambda m: setattr(m.info, "trade_stops_level", 100_000),
    lambda m: setattr(m.info, "volume_min", 5.0),
    lambda m: m.open_positions.append(NS(ticket=9, symbol="EURUSD", type=0, volume=1.0, sl=0.0, magic=0)),
    lambda m: m.open_positions.extend(NS(ticket=i, symbol=f"X{i}", type=0, volume=1.0, sl=1.0, magic=MAGIC) for i in (7, 8)),
])
def test_skips_when_it_is_not_safe(market, tmp_path, change):
    change(market)
    bot_for(market, tmp_path).step()
    assert market.sent == []


def test_closes_a_trade_that_lost_its_stop(market, tmp_path):
    market.drop_stop = True
    bot = bot_for(market, tmp_path)
    bot.step()
    bot.step()
    assert market.open_positions == []


# --- loss limits ---

def test_daily_limit_closes_only_robot_trades_and_survives_a_restart(market, tmp_path):
    bot = bot_for(market, tmp_path)
    bot.step()
    market.open_positions.append(NS(ticket=99, symbol="GBPUSD", type=0, volume=1.0, sl=0.0, magic=0))
    market.acc.equity = 9_790.0
    bot.step()
    assert [p.ticket for p in market.open_positions] == [99]
    market.acc.equity = 9_900.0
    again = bot_for(market, tmp_path)
    again.step()
    assert again.limits.day_stopped
    market.end += 24
    again.step()
    assert not again.limits.day_stopped


def test_closing_is_tried_again_after_a_failure(market, tmp_path):
    bot = bot_for(market, tmp_path)
    bot.step()
    market.acc.equity, market.reply = 9_000.0, "refused"
    bot.step()
    assert len(market.open_positions) == 1
    market.reply = "done"
    bot.step()
    assert market.open_positions == []


def test_total_limit_stays_on_the_next_day():
    limits = Limits()
    assert limits.update(10_000, 1, 5, 10) is None
    assert limits.update(9_600, 2, 5, 10) is None
    assert "total" in limits.update(9_000, 3, 5, 10)
    assert "total" in limits.update(9_900, 4, 5, 10)


@pytest.mark.parametrize("equity,loss,expected", [(10_000, 500, 0.1), (10_000, 510, 0.09), (100, 500, 0.0), (10_000, 0, 0.0), (1e9, 1, 100.0)])
def test_lot_size(equity, loss, expected):
    assert lot_size(equity, 0.5, loss, 0.01, 100, 0.01) == pytest.approx(expected)


# --- settings ---

def test_the_config_file_is_valid():
    assert load(ROOT / "config.toml").risk_percent <= 1


@pytest.mark.parametrize("section,name,value", [
    ("risk", "risk_percent", 5), ("risk", "daily_loss_percent", 50), ("risk", "max_positions", 100), ("risk", "risk_percent", "1"),
    ("risk", "risk_percent", float("nan")), ("strategy", "fast", 50),
])
def test_refuses_unsafe_settings(section, name, value):
    with pytest.raises(ConfigError):
        parse({**RAW, section: {**RAW[section], name: value}})


def test_suggests_the_brokers_name(market):
    with pytest.raises(BrokerError, match="EURUSDm"):
        Broker(market).symbol("EURUSDx")


def test_not_enough_history():
    assert read_signal([Bar(0, 1, 1, 1)] * 5, 3, 10, 5, 2.0) is None


# --- the program ---

def test_stop_closes_the_robots_trades_and_ends(market, tmp_path, monkeypatch):
    from robot import __main__ as program
    monkeypatch.setattr(program, "DATA", tmp_path)
    monkeypatch.setattr(program, "STOP", tmp_path / "STOP")
    open_before_stop = []

    def wait(_):
        open_before_stop.append(len(market.open_positions))
        (tmp_path / "STOP").touch()
    monkeypatch.setattr(program.time, "sleep", wait)
    broker = Broker(market)
    broker.connect()
    program.run(broker, CONFIG)
    assert open_before_stop == [1] and market.open_positions == []
    assert not (tmp_path / "STOP").exists()


def test_a_locked_diary_does_not_stop_the_robot(market, tmp_path):
    (tmp_path / "diary.csv").mkdir()  # cannot be written, like a file open in Excel
    bot_for(market, tmp_path).step()
    assert len(market.sent) == 1
