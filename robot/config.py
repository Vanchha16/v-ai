"""Reads config.toml and refuses unsafe settings."""
import tomllib
from dataclasses import dataclass
from pathlib import Path

TIMEFRAMES = {"M15": 15, "M30": 30, "H1": 60, "H4": 240, "D1": 1440}  # minutes


class ConfigError(Exception):
    pass


@dataclass(frozen=True)
class Config:
    symbols: tuple[str, ...]
    timeframe: str
    fast: int
    slow: int
    atr: int
    stop_atr: float
    risk_percent: float
    max_positions: int
    daily_loss_percent: float
    total_loss_percent: float
    max_spread_percent: float

    @property
    def bar_seconds(self) -> int:
        return TIMEFRAMES[self.timeframe] * 60


# name: (type, lowest, highest). The highest values are hard limits.
LIMITS = {
    "strategy": {"fast": (int, 2, 500), "slow": (int, 3, 1000), "atr": (int, 2, 200), "stop_atr": (float, 0.5, 10)},
    "risk": {
        "risk_percent": (float, 0.01, 1), "max_positions": (int, 1, 5), "daily_loss_percent": (float, 0.1, 5),
        "total_loss_percent": (float, 1, 20), "max_spread_percent": (float, 0.1, 50),
    },
}


def parse(raw: dict) -> Config:
    symbols = raw.get("symbols")
    if not isinstance(symbols, list) or not symbols or not all(isinstance(s, str) and s for s in symbols):
        raise ConfigError("symbols must be a list of names, such as [\"EURUSD\"].")
    if len(set(symbols)) != len(symbols):
        raise ConfigError("symbols has the same name twice.")
    if raw.get("timeframe") not in TIMEFRAMES:
        raise ConfigError(f"timeframe must be one of {', '.join(TIMEFRAMES)}.")
    values = {}
    for section, fields in LIMITS.items():
        for name, (kind, low, high) in fields.items():
            v = raw.get(section, {}).get(name)
            ok = isinstance(v, int if kind is int else (int, float)) and not isinstance(v, bool)
            if not ok or not low <= v <= high:
                raise ConfigError(f"{section}.{name} must be a number from {low} to {high}.")
            values[name] = v
    if values["fast"] >= values["slow"]:
        raise ConfigError("strategy.fast must be smaller than strategy.slow.")
    return Config(symbols=tuple(symbols), timeframe=raw["timeframe"], **values)


def load(path: Path) -> Config:
    try:
        return parse(tomllib.loads(path.read_text(encoding="utf-8")))
    except (OSError, tomllib.TOMLDecodeError) as e:
        raise ConfigError(f"Cannot read {path.name}: {e}") from e
