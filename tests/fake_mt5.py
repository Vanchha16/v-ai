"""A pretend MetaTrader 5. No real terminal, account or broker is used in the tests."""
from types import SimpleNamespace as NS


class FakeMT5:
    ACCOUNT_TRADE_MODE_DEMO, ACCOUNT_TRADE_MODE_CONTEST, ACCOUNT_TRADE_MODE_REAL = 0, 1, 2
    TIMEFRAME_H1 = 16385
    POSITION_TYPE_BUY, POSITION_TYPE_SELL = 0, 1
    ORDER_TYPE_BUY, ORDER_TYPE_SELL = 0, 1
    ORDER_FILLING_FOK, ORDER_FILLING_IOC, ORDER_FILLING_RETURN = 0, 1, 2
    TRADE_ACTION_DEAL, ORDER_TIME_GTC = 1, 0
    TRADE_RETCODE_PLACED, TRADE_RETCODE_DONE, TRADE_RETCODE_DONE_PARTIAL = 10008, 10009, 10010

    def __init__(self, closes, mode=0):
        self.acc = NS(login=1, trade_mode=mode, balance=10_000.0, equity=10_000.0, currency="USD", trade_allowed=True)
        self.term = NS(connected=True, trade_allowed=True)
        self.info = NS(filling_mode=1, trade_stops_level=0, point=0.00001, digits=5, volume_min=0.01, volume_max=100.0, volume_step=0.01)
        self.closes, self.end, self.spread = closes, len(closes), 0.0001
        self.late, self.sent, self.open_positions, self.reply, self.drop_stop = 5, [], [], "done", False

    @property
    def price(self):
        return self.closes[self.end - 1]

    def initialize(self): return True
    def last_error(self): return (0, "pretend error")
    def account_info(self): return self.acc
    def terminal_info(self): return self.term
    def symbol_select(self, name, on): return name == "EURUSD"
    def symbols_get(self, group): return (NS(name="EURUSDm"),)
    def symbol_info(self, name): return self.info
    def symbol_info_tick(self, name): return NS(bid=self.price, ask=self.price + self.spread, time=self.end * 3600 + self.late)

    def copy_rates_from_pos(self, name, tf, start, count):
        assert start == 1, "the unfinished candle must not be used"
        return [{"time": i * 3600, "high": self.closes[i] + 0.0005, "low": self.closes[i] - 0.0005, "close": self.closes[i]}
                for i in range(max(0, self.end - count), self.end)]

    def positions_get(self): return tuple(self.open_positions)
    def order_calc_profit(self, kind, name, lots, start, end): return (end - start) * (1 if kind == 0 else -1) * 100_000 * lots
    def order_check(self, request): return NS(retcode=0, comment="Done")

    def order_send(self, r):
        self.sent.append(r)
        if self.reply == "lost":
            return None
        if self.reply == "refused":
            return NS(retcode=10018, comment="Market closed")
        if "position" in r:
            self.open_positions = [p for p in self.open_positions if p.ticket != r["position"]]
        else:
            self.open_positions.append(NS(ticket=len(self.sent), symbol=r["symbol"], type=r["type"], volume=r["volume"],
                                          sl=0.0 if self.drop_stop else r["sl"], magic=r["magic"]))
        return NS(retcode=10009, volume=r["volume"], price=r["price"], comment="Done")
