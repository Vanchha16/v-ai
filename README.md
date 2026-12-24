# V-AI trading robot (demo only)

A robot that trades forex on a MetaTrader 5 **demo** account. It refuses to trade on any other account.
It follows fixed rules. No AI chooses the trades. The rules are an example to test, not advice, and they may lose.

## Start

You need Windows, Python 3.12 and MetaTrader 5.

1. Open MetaTrader 5 and log in to your **demo** account. Never write your password in these files.
2. Double-click `check.bat`. It shows your account and prices, and buys nothing.
3. If a name is wrong, change `symbols` in `config.toml` to your broker's names.
4. Press the **Algo Trading** button in MetaTrader 5 so it is on.
5. Double-click `start.bat`. Keep that window, MetaTrader 5 and the computer on.
6. Double-click `stop.bat` to close the robot's trades and stop.

If the computer or robot goes off, open trades keep their stop loss at the broker, but the robot cannot close them when the trend changes or a loss limit is reached.

## What it does

- Looks at each finished 1-hour candle of EURUSD, GBPUSD and USDJPY. In `config.toml` they end in "m" (such as `EURUSDm`), because that is how this broker writes them.
- Buys when the 20-candle average crosses above the 100-candle average, and sells when it crosses below.
- Sends a stop loss with every trade. Closes the trade when the averages cross back.
- It can go days without a trade. That is normal.

## Safety limits (`config.toml`)

- About 0.5% of the account planned at risk per trade, 2 trades at once. A price jump can lose more than planned.
- 2% loss in a day: closes its trades and waits until tomorrow (broker time).
- 10% below the highest balance: stops until you run `.venv\Scripts\python -m robot reset`.
- The loss limits look at the whole account, so your own trades count too. The robot never closes your own trades.

## Files

| File | What it is |
| --- | --- |
| `data/diary.csv` | Everything the robot did, and why it skipped trades |
| `robot/strategy.py` | When to buy and sell |
| `robot/risk.py` | Trade size and loss limits |
| `robot/broker.py` | MetaTrader 5 orders and the demo lock |
| `robot/bot.py` | Puts it together |

## Tests

```powershell
.venv\Scripts\python -m pip install -r requirements-dev.txt
.venv\Scripts\python -m pytest
```

The tests use a pretend MetaTrader, so they never touch an account.
