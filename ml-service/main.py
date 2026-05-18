"""
FastAPI ML service for stock volatility prediction and market data.
Port: 8000
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, List, Optional
import logging

from services.market_data import (
    get_current_price,
    get_daily_change_pct,
    get_batch_prices,
    get_batch_daily_change,
)
from models.volatility_model import predict_volatility

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Portfolio ML Service",
    description="Market data and volatility prediction service",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:8080", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class SymbolsRequest(BaseModel):
    symbols: List[str]


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------

@app.get("/health")
def health():
    return {"status": "ok", "service": "portfolio-ml-service"}


# ---------------------------------------------------------------------------
# Price endpoints
# ---------------------------------------------------------------------------

@app.get("/price/{symbol}")
def get_price(symbol: str):
    symbol = symbol.upper()
    price = get_current_price(symbol)
    if price is None:
        raise HTTPException(status_code=404, detail=f"Price not found for {symbol}")
    change = get_daily_change_pct(symbol)
    return {"symbol": symbol, "price": price, "dailyChangePct": change}


@app.post("/prices/batch")
def batch_prices(request: SymbolsRequest) -> Dict[str, Optional[float]]:
    symbols = [s.upper() for s in request.symbols]
    return get_batch_prices(symbols)


# ---------------------------------------------------------------------------
# Daily change endpoints
# ---------------------------------------------------------------------------

@app.post("/daily-change/batch")
def batch_daily_change(request: SymbolsRequest) -> Dict[str, Optional[float]]:
    symbols = [s.upper() for s in request.symbols]
    return get_batch_daily_change(symbols)


# ---------------------------------------------------------------------------
# Volatility endpoints
# ---------------------------------------------------------------------------

@app.get("/volatility/{symbol}")
def get_volatility(symbol: str):
    symbol = symbol.upper()
    vol = predict_volatility(symbol)
    if vol is None:
        raise HTTPException(status_code=404, detail=f"Unable to compute volatility for {symbol}")
    return {"symbol": symbol, "predictedVolatility5d": vol, "unit": "annualized_%"}


@app.post("/volatility/batch")
def batch_volatility(request: SymbolsRequest) -> Dict[str, Optional[float]]:
    symbols = [s.upper() for s in request.symbols]
    result: Dict[str, Optional[float]] = {}
    for sym in symbols:
        result[sym] = predict_volatility(sym)
    return result
