"""
Volatility prediction model using scikit-learn.

Features: rolling std (5d, 10d, 20d), RSI(14), Average True Range (ATR)
Target: next-5-day realized volatility (annualized %)
Model: RandomForestRegressor with per-symbol caching
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from typing import Optional, Dict
import logging
from services.market_data import get_historical_data

logger = logging.getLogger(__name__)

# In-memory cache: symbol -> (pipeline, last_features)
_model_cache: Dict[str, Pipeline] = {}

TRADING_DAYS_PER_YEAR = 252


def _compute_rsi(close: pd.Series, window: int = 14) -> pd.Series:
    delta = close.diff()
    gain = delta.clip(lower=0)
    loss = -delta.clip(upper=0)
    avg_gain = gain.rolling(window=window, min_periods=window).mean()
    avg_loss = loss.rolling(window=window, min_periods=window).mean()
    rs = avg_gain / (avg_loss + 1e-10)
    return 100 - (100 / (1 + rs))


def _compute_atr(high: pd.Series, low: pd.Series, close: pd.Series, window: int = 14) -> pd.Series:
    tr = pd.concat([
        high - low,
        (high - close.shift()).abs(),
        (low - close.shift()).abs()
    ], axis=1).max(axis=1)
    return tr.rolling(window=window, min_periods=1).mean()


def _build_features(df: pd.DataFrame) -> pd.DataFrame:
    """Compute all ML features from OHLCV data."""
    close = df["Close"]
    high = df["High"]
    low = df["Low"]

    feat = pd.DataFrame(index=df.index)

    # Returns
    feat["return_1d"] = close.pct_change()

    # Rolling volatility features (annualized std of daily returns)
    for window in [5, 10, 20]:
        feat[f"vol_{window}d"] = (
            close.pct_change()
                 .rolling(window)
                 .std()
             * np.sqrt(TRADING_DAYS_PER_YEAR)
             * 100
        )

    # Momentum
    feat["rsi_14"] = _compute_rsi(close)

    # ATR normalized by close price
    feat["atr_14_norm"] = _compute_atr(high, low, close) / (close + 1e-10) * 100

    # Price position in 20d range
    rolling_high = high.rolling(20).max()
    rolling_low = low.rolling(20).min()
    feat["price_position"] = (close - rolling_low) / (rolling_high - rolling_low + 1e-10)

    # Volume momentum
    feat["volume_change"] = df["Volume"].pct_change().clip(-5, 5)

    # Target: next-5-day realized volatility
    feat["target"] = (
        close.pct_change()
             .shift(-5)      # look forward 5 days
             .rolling(5)
             .std()
         * np.sqrt(TRADING_DAYS_PER_YEAR)
         * 100
    )

    return feat.dropna()


def _train_model(symbol: str, df: pd.DataFrame) -> Optional[Pipeline]:
    """Train a RandomForestRegressor for a given symbol."""
    try:
        feat_df = _build_features(df)
        if len(feat_df) < 50:
            logger.warning(f"Insufficient data to train model for {symbol}")
            return None

        feature_cols = [c for c in feat_df.columns if c != "target"]
        X = feat_df[feature_cols].values
        y = feat_df["target"].values

        pipeline = Pipeline([
            ("scaler", StandardScaler()),
            ("model", RandomForestRegressor(
                n_estimators=100,
                max_depth=8,
                min_samples_leaf=5,
                random_state=42,
                n_jobs=-1
            ))
        ])

        # Train on all but last 5 rows (which are the prediction target)
        pipeline.fit(X[:-5], y[:-5])
        logger.info(f"Model trained for {symbol} with {len(X)} samples")
        return pipeline

    except Exception as e:
        logger.error(f"Failed to train model for {symbol}: {e}")
        return None


def predict_volatility(symbol: str) -> Optional[float]:
    """
    Returns the predicted 5-day forward realized volatility (annualized %) for a symbol.
    Trains the model on first call; cached in memory thereafter.
    """
    symbol = symbol.upper()

    # Fetch historical data
    df = get_historical_data(symbol, period="2y")
    if df is None or len(df) < 60:
        logger.warning(f"Not enough data for {symbol}, falling back to historical vol")
        return _fallback_volatility(symbol)

    # Train or retrieve cached model
    if symbol not in _model_cache:
        model = _train_model(symbol, df)
        if model is None:
            return _fallback_volatility(symbol)
        _model_cache[symbol] = model

    pipeline = _model_cache[symbol]

    try:
        feat_df = _build_features(df)
        if feat_df.empty:
            return _fallback_volatility(symbol)

        feature_cols = [c for c in feat_df.columns if c != "target"]
        latest_features = feat_df[feature_cols].iloc[-1].values.reshape(1, -1)
        prediction = float(pipeline.predict(latest_features)[0])
        return round(max(0.0, prediction), 2)

    except Exception as e:
        logger.error(f"Prediction failed for {symbol}: {e}")
        return _fallback_volatility(symbol)


def _fallback_volatility(symbol: str) -> Optional[float]:
    """Returns 30-day historical vol if ML model can't run."""
    try:
        df = get_historical_data(symbol, period="3mo")
        if df is None or df.empty:
            return None
        vol = df["Close"].pct_change().std() * np.sqrt(TRADING_DAYS_PER_YEAR) * 100
        return round(float(vol), 2)
    except Exception:
        return None
