# Stock Portfolio Rebalancer & Risk Manager

![Java](https://img.shields.io/badge/Java-17-orange?logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.2-brightgreen?logo=springboot)
![React](https://img.shields.io/badge/React-18-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Python](https://img.shields.io/badge/Python-3.11-yellow?logo=python)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110-teal?logo=fastapi)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue?logo=postgresql)
![Docker](https://img.shields.io/badge/Docker-Compose-blue?logo=docker)

A full-stack FinTech application that helps investors maintain target portfolio allocations by detecting drift, predicting market volatility with a machine learning model, and generating precise buy/sell recommendations.

---

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Quick Start — Docker (Recommended)](#quick-start--docker-recommended)
- [Manual Setup — Local Development](#manual-setup--local-development)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [ML Model](#ml-model)
- [Tech Stack](#tech-stack)
- [Known Limitations](#known-limitations)
- [License](#license)

---

## Features

- **JWT Authentication** — register and log in with BCrypt-hashed passwords and 24-hour JWT tokens
- **Portfolio Management** — create and manage multiple portfolios, each with its own risk profile
- **Live Market Data** — real-time prices and daily change percentages via Yahoo Finance (no API key required)
- **ML Volatility Prediction** — a RandomForestRegressor trained on 2 years of OHLCV history predicts 5-day forward volatility using rolling standard deviation, RSI(14), ATR(14), price position, and volume momentum features; falls back to 30-day historical volatility if training fails
- **Drift Detection** — tracks how far each position's current weight deviates from its target allocation
- **Rebalance Engine** — generates actionable buy/sell trade recommendations with exact USD amounts
- **Risk Tolerance Tiers**

  | Level | Drift Threshold | Max Single Asset |
  |-------|----------------|------------------|
  | Conservative | 5% | 15% |
  | Moderate | 10% | 25% |
  | Aggressive | 15% | 40% |

- **Interactive Dashboard** — Recharts pie charts for allocation, bar charts for drift, sortable position tables

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser                               │
│          React 18 + TypeScript + Tailwind + Recharts         │
│                      localhost:5173                          │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP + JWT
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   Spring Boot 3.2 API                        │
│              Spring Security · Spring Data JPA               │
│                      localhost:8080                          │
│                                                              │
│   AuthController   PortfolioController   RebalanceController │
│   AuthService      PortfolioService      RebalanceService    │
│   JwtUtil          VolatilityClient      GlobalExceptionHandler│
└──────────┬──────────────────────────────┬───────────────────┘
           │ JPA / Hibernate              │ HTTP (WebClient)
           ▼                              ▼
┌──────────────────┐          ┌──────────────────────────────┐
│  PostgreSQL 16   │          │    FastAPI ML Service         │
│  port 5432       │          │    Python 3.11 + scikit-learn │
│                  │          │    yfinance · pandas · numpy  │
│  users           │          │    localhost:8000             │
│  portfolios      │          │                               │
│  positions       │          │  /price · /volatility         │
└──────────────────┘          │  /prices/batch · /drift       │
                              └──────────────────────────────┘
```

**Project layout**

```
portfolio-rebalancer/
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/main/java/com/portfolio/
│       ├── config/       (JWT, Security, WebClient, ExceptionHandler)
│       ├── controller/   (Auth, Portfolio, Rebalance)
│       ├── dto/          (request/response DTOs)
│       ├── model/        (User, Portfolio, Position, RiskTolerance)
│       ├── repository/   (JPA repositories)
│       └── service/      (Auth, Portfolio, Rebalance, VolatilityClient)
├── ml-service/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── main.py
│   ├── models/volatility_model.py
│   └── services/market_data.py
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    └── src/
        ├── App.tsx
        ├── pages/        (Login, Dashboard, PortfolioDetail)
        ├── components/   (Navbar, charts, modals, badges)
        ├── services/     (Axios API client)
        ├── store/        (Zustand auth store)
        └── types/        (TypeScript interfaces)
```

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Docker & Docker Compose | 24+ | https://docs.docker.com/get-docker/ |
| Java (for manual backend run) | 17+ | https://adoptium.net |
| Node.js (for manual frontend run) | 18+ | https://nodejs.org |
| Python (for manual ML run) | 3.11+ | https://python.org |
| PostgreSQL (for manual DB) | 16+ | https://postgresql.org |

---

## Quick Start — Docker (Recommended)

This is the easiest way to run all four services with a single command.

```bash
git clone https://github.com/sakethtadepalli/portfolio-rebalancer.git
cd portfolio-rebalancer
docker compose up --build
```

Once all containers are healthy:

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8080 |
| ML Service (docs) | http://localhost:8000/docs |
| PostgreSQL | localhost:5432 |

To stop:

```bash
docker compose down
# To also remove the database volume:
docker compose down -v
```

---

## Manual Setup — Local Development

Use this if you want hot-reload for active development.

### Step 1 — PostgreSQL

Either use an existing local installation, or spin one up with Docker:

```bash
docker run -d \
  --name portfolio_pg \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=portfolio_db \
  -p 5432:5432 \
  postgres:16-alpine
```

### Step 2 — ML Service

```bash
cd ml-service
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --port 8000 --reload
```

Interactive API docs: http://localhost:8000/docs

### Step 3 — Backend (Spring Boot)

```bash
cd backend

# Set environment variables to match your local Postgres setup
export SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/portfolio_db
export SPRING_DATASOURCE_USERNAME=postgres
export SPRING_DATASOURCE_PASSWORD=postgres
export ML_SERVICE_URL=http://localhost:8000

./mvnw spring-boot:run
```

API runs on: http://localhost:8080

### Step 4 — Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Opens on: http://localhost:5173

---

## Environment Variables

The following variables can be set to configure the backend. When using Docker Compose they are already set in `docker-compose.yml`.

| Variable | Default (docker-compose) | Description |
|----------|--------------------------|-------------|
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://db:5432/portfolio_db` | JDBC connection string |
| `SPRING_DATASOURCE_USERNAME` | `postgres` | Database username |
| `SPRING_DATASOURCE_PASSWORD` | `postgres` | Database password |
| `ML_SERVICE_URL` | `http://ml-service:8000` | Base URL of the FastAPI ML service |
| `JWT_SECRET` | *(hardcoded in application.yml)* | Secret key for JWT signing — **externalize before deploying** |

---

## API Reference

All endpoints except `/api/auth/*` require the header:
```
Authorization: Bearer <token>
```

### Authentication

| Method | Endpoint | Request Body | Response |
|--------|----------|-------------|----------|
| POST | `/api/auth/register` | `{username, email, password}` | `{token, username}` |
| POST | `/api/auth/login` | `{username, password}` | `{token, username}` |

### Portfolios

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/portfolios` | List all portfolios for the authenticated user |
| POST | `/api/portfolios` | Create a new portfolio |
| GET | `/api/portfolios/{id}` | Get a single portfolio by ID |
| PUT | `/api/portfolios/{id}` | Update portfolio name, description, or risk tolerance |
| DELETE | `/api/portfolios/{id}` | Delete a portfolio and all its positions |

**Portfolio body example:**
```json
{
  "name": "Growth Portfolio",
  "description": "Tech-heavy long-term holdings",
  "riskTolerance": "MODERATE"
}
```
`riskTolerance` must be one of: `CONSERVATIVE`, `MODERATE`, `AGGRESSIVE`

### Positions

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/portfolios/{id}/positions` | List positions enriched with live price data |
| POST | `/api/portfolios/{id}/positions` | Add a position to a portfolio |
| DELETE | `/api/portfolios/{id}/positions/{posId}` | Remove a position |

**Position body example:**
```json
{
  "ticker": "AAPL",
  "companyName": "Apple Inc.",
  "shares": 10,
  "targetWeight": 0.30,
  "avgCost": 175.50
}
```

### Rebalancing

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/portfolios/{id}/drift` | Returns drift percentage for every position |
| GET | `/api/portfolios/{id}/rebalance` | Returns trade recommendations (buy/sell + exact USD amount) |

### ML Service (FastAPI)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check — returns `{status: "healthy"}` |
| GET | `/price/{symbol}` | Current price and daily change for one symbol |
| POST | `/prices/batch` | Batch prices — body: `{"symbols": ["AAPL", "MSFT"]}` |
| GET | `/volatility/{symbol}` | Predicted 5-day forward volatility for one symbol |
| POST | `/volatility/batch` | Batch volatility — body: `{"symbols": ["AAPL", "MSFT"]}` |
| POST | `/daily-change/batch` | Batch daily percentage change |

---

## ML Model

The ML service trains a `RandomForestRegressor` per ticker symbol on-demand using 2 years of daily OHLCV data from Yahoo Finance.

**Input features:**

| Feature | Description |
|---------|-------------|
| `rolling_std_5` | 5-day annualized return standard deviation |
| `rolling_std_10` | 10-day annualized return standard deviation |
| `rolling_std_20` | 20-day annualized return standard deviation |
| `rsi_14` | Relative Strength Index (14-day) |
| `atr_14` | Average True Range normalized by close price |
| `price_position` | Where current price sits in its 20-day high/low range |
| `volume_momentum` | Day-over-day volume change ratio |

**Target:** Next 5-day realized volatility (annualized %)

Trained models are cached in memory per symbol. If training fails (e.g., insufficient history for a new ticker), the service falls back to the trailing 30-day historical volatility.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Recharts, Zustand, Axios |
| Backend | Java 17, Spring Boot 3.2, Spring Security, Spring Data JPA, JJWT 0.12 |
| ML Service | Python 3.11, FastAPI, scikit-learn, yfinance, pandas, NumPy, joblib |
| Database | PostgreSQL 16 |
| Auth | BCrypt password hashing + JWT (24-hour expiry) |
| Infrastructure | Docker, Docker Compose, Nginx (frontend serving) |

---

## Known Limitations

- **JWT secret is hardcoded** in `application.yml` — externalize via environment variable before any production deployment
- **CORS is restricted to `localhost`** — update `SecurityConfig.java` to allow your deployed domain
- **No database migrations** — uses Hibernate `ddl-auto: update`, which is fine for development but not recommended for production (consider Flyway or Liquibase)
- **No test suite** — unit and integration tests have not been written yet
- **No pagination** — all portfolios and positions are returned in a single response; may be slow with very large datasets
- **Synchronous ML calls** — the backend uses `.block()` on reactive WebClient calls to the ML service; acceptable at low concurrency but could become a bottleneck under heavy load

---

## License

This project is open source and available under the [MIT License](LICENSE).
