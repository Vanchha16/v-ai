"""Trade size and loss limits. These rules can only block or shrink trades, never make them bigger."""
import math
from dataclasses import dataclass


def lot_size(equity: float, risk_percent: float, loss_per_lot: float, lot_min: float, lot_max: float, lot_step: float) -> float:
    """Lots so that hitting the stop loses about risk_percent. 0 when even the smallest trade risks too much."""
    if equity <= 0 or loss_per_lot <= 0 or lot_step <= 0:
        return 0.0
    lots = equity * risk_percent / 100 / loss_per_lot
    lots = min(math.floor(lots / lot_step + 1e-9) * lot_step, lot_max)
    return round(lots, 8) if lots >= lot_min - 1e-9 else 0.0


@dataclass
class Limits:
    """Remembered between restarts, so restarting the robot does not reset a loss limit."""
    day: int = -1
    day_equity: float = 0.0
    peak_equity: float = 0.0
    day_stopped: bool = False
    stopped: bool = False

    def update(self, equity: float, day: int, daily_percent: float, total_percent: float) -> str | None:
        """Call often. Returns why trading must stop, or None."""
        if day > self.day:
            self.day, self.day_equity, self.day_stopped = day, equity, False
        self.peak_equity = max(self.peak_equity, equity)
        if equity <= self.peak_equity * (1 - total_percent / 100):
            self.stopped = True
        if equity <= self.day_equity * (1 - daily_percent / 100):
            self.day_stopped = True
        if self.stopped:
            return "total loss limit reached. Trading stays off until you run: robot reset"
        if self.day_stopped:
            return "daily loss limit reached. Trading starts again tomorrow"
        return None
