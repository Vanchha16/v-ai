"""Trend following with two moving averages. Only looks at finished candles."""
from dataclasses import dataclass
from typing import Sequence


@dataclass(frozen=True)
class Bar:
    time: int  # when the candle opened, in broker time
    high: float
    low: float
    close: float


@dataclass(frozen=True)
class Signal:
    trend: int        # 1 up, -1 down, 0 unclear
    entry: int        # 1 buy, -1 sell, 0 nothing: only on the candle where the averages cross
    stop_distance: float


def ema(values: Sequence[float], period: int) -> list[float]:
    k = 2 / (period + 1)
    out = [values[0]]
    for v in values[1:]:
        out.append(v * k + out[-1] * (1 - k))
    return out


def average_range(bars: Sequence[Bar], period: int) -> float:
    ranges = [max(b.high - b.low, abs(b.high - a.close), abs(b.low - a.close)) for a, b in zip(bars, bars[1:])]
    return sum(ranges[-period:]) / period


def bars_needed(slow: int, atr: int) -> int:
    """Enough history for the slow average to settle."""
    return max(slow * 4, atr + 2)


def read_signal(bars: Sequence[Bar], fast: int, slow: int, atr: int, stop_atr: float) -> Signal | None:
    """None when there is not enough history."""
    if len(bars) < bars_needed(slow, atr):
        return None
    closes = [b.close for b in bars]
    f, s = ema(closes, fast), ema(closes, slow)
    side = lambda i: (f[i] > s[i]) - (f[i] < s[i])
    now, before = side(-1), side(-2)
    entry = now if now != 0 and before != now else 0
    return Signal(now, entry, average_range(bars, atr) * stop_atr)
