"""
Market data service using yfinance.
Fetches current prices, daily change, and historical OHLCV data.
"""

import yfinance as yf
import pandas as pd
from datetime import datetime, timedelta
from functools import lru_cache
from typing import Dict, List, Optional
import logging

logger = logging.getLogger(__name__)


def get_current_price(symbol: str) -> Optional[float]:
    """Returns the latest closing price for a ticker."""
    try:
        ticker = yf.Ticker(symbol)
        hist = ticker.history(period="2d")
        if hist.empty:
            return None
        return float(hist["Close"].iloc[-1])
    except Exception as e:
        logger.error(f"Error fetching price for {symbol}: {e}")
        return None


def get_daily_change_pct(symbol: str) -> Optional[float]:
    """Returns the daily percentage change for a ticker."""
    try:
        ticker = yf.Ticker(symbol)
        hist = ticker.history(period="2d")
        if len(hist) < 2:
            return None
        prev_close = float(hist["Close"].iloc[-2])
        curr_close = float(hist["Close"].iloc[-1])
        if prev_close == 0:
            return None
        return ((curr_close - prev_close) / prev_close) * 100
    except Exception as e:
        logger.error(f"Error fetching daily change for {symbol}: {e}")
        return None


def get_batch_prices(symbols: List[str]) -> Dict[str, Optional[float]]:
    """Fetches current prices for multiple tickers in one yfinance call."""
    result: Dict[str, Optional[float]] = {}
    if not symbols:
        return result
    try:
        tickers = yf.Tickers(" ".join(symbols))
        for sym in symbols:
            try:
                hist = tickers.tickers[sym].history(period="2d")
                if hist.empty:
                    result[sym] = None
                else:
                    result[sym] = float(hist["Close"].iloc[-1])
            except Exception:
                result[sym] = None
    except Exception as e:
        logger.error(f"Error fetching batch prices: {e}")
        for sym in symbols:
            result[sym] = None
    return result


def get_batch_daily_change(symbols: List[str]) -> Dict[str, Optional[float]]:
    """Fetches daily change % for multiple tickers."""
    result: Dict[str, Optional[float]] = {}
    if not symbols:
        return result
    try:
        tickers = yf.Tickers(" ".join(symbols))
        for sym in symbols:
            try:
                hist = tickers.tickers[sym].history(period="5d")
                if len(hist) < 2:
                    result[sym] = None
                else:
                    prev = float(hist["Close"].iloc[-2])
                    curr = float(hist["Close"].iloc[-1])
                    result[sym] = ((curr - prev) / prev) * 100 if prev != 0 else None
            except Exception:
                result[sym] = None
    except Exception as e:
        logger.error(f"Error fetching batch daily change: {e}")
        for sym in symbols:
            result[sym] = None
    return result


def get_historical_data(symbol: str, period: str = "2y") -> Optional[pd.DataFrame]:
    """
    Returns a DataFrame with OHLCV data for volatility feature engineering.
    Columns: Open, High, Low, Close, Volume
    """
    try:
        ticker = yf.Ticker(symbol)
        hist = ticker.history(period=period)
        if hist.empty or len(hist) < 30:
            return None
        return hist[["Open", "High", "Low", "Close", "Volume"]].copy()
    except Exception as e:
        logger.error(f"Error fetching historical data for {symbol}: {e}")
        return None
