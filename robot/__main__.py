"""Commands: check, run, stop, reset."""
import msvcrt
import sys
import time
from pathlib import Path

from .bot import Bot
from .broker import Broker, BrokerError, NotDemoError
from .config import ConfigError, load
from .risk import Limits
from .strategy import bars_needed, read_signal

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
STOP = DATA / "STOP"
PAUSE = 5  # seconds between looks


def only_one():
    """Two robots would open every trade twice."""
    DATA.mkdir(exist_ok=True)
    lock = (DATA / "robot.lock").open("w")
    try:
        msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
    except OSError:
        raise SystemExit("The robot is already running in another window.")
    return lock


def check(broker, config):
    a = broker.account()
    print(f"Demo account: yes   Balance: {a.balance:.2f} {a.currency}   Equity: {a.equity:.2f}")
    print(f"Algo Trading button: {'on' if broker.trading_allowed() else 'OFF - turn it on in MetaTrader 5'}")
    for s in config.symbols:
        try:
            broker.symbol(s)
            q = broker.quote(s)
            sig = read_signal(broker.bars(s, config.timeframe, bars_needed(config.slow, config.atr)), config.fast, config.slow, config.atr, config.stop_atr)
            trend = "not enough history" if sig is None else {1: "up", -1: "down", 0: "unclear"}[sig.trend]
            print(f"{s}: price {q.bid}, trend {trend}")
        except BrokerError as e:
            print(f"{s}: {e}")
    print("Nothing was bought or sold.")


def run(broker, config):
    STOP.unlink(missing_ok=True)
    bot = Bot(broker, config, DATA)
    bot.note("START", "", f"demo account, watching {', '.join(config.symbols)} on {config.timeframe}")
    print("To close the robot's trades and stop, run stop.bat. Ctrl+C stops the robot but leaves its trades open with their stop loss.")
    while True:
        try:
            if STOP.exists():
                left = bot.close_mine("you pressed stop")
                if left == 0:
                    STOP.unlink(missing_ok=True)
                    return bot.note("END", "", "stopped, and the robot has no open trades")
                bot.note_once("stopping", "WAIT", "", f"{left} trades cannot be closed yet. Still trying")
            else:
                bot.step()
                bot.said.pop("main", None)
        except BrokerError as e:
            bot.note_once("main", "ERROR", "", f"{e} Trying again.")
            broker.mt5.initialize()
        time.sleep(PAUSE)


def main() -> int:
    command = sys.argv[1] if len(sys.argv) == 2 else ""
    if command not in ("check", "run", "stop", "reset"):
        print("Use: python -m robot check | run | stop | reset")
        return 2
    if command == "stop":
        DATA.mkdir(exist_ok=True)
        STOP.touch()
        print("Stop sent. Look at the robot window: it closes its trades, then ends.")
        print("If the robot is not running, close trades yourself in MetaTrader 5.")
        return 0
    import MetaTrader5 as mt5
    broker = Broker(mt5)
    try:
        config = load(ROOT / "config.toml")
        lock = only_one() if command != "check" else None
        broker.connect()
        if command == "check":
            check(broker, config)
        elif command == "reset":
            bot = Bot(broker, config, DATA)
            bot.limits = Limits()
            bot.save()
            bot.note("RESET", "", "loss limits start again from today's balance")
        else:
            run(broker, config)
        del lock
        return 0
    except (ConfigError, BrokerError, NotDemoError) as e:
        print(f"STOPPED: {e}")
        return 1
    except KeyboardInterrupt:
        print("Robot stopped. Its open trades still have their stop loss at the broker.")
        return 0
    finally:
        mt5.shutdown()


if __name__ == "__main__":
    sys.exit(main())
