export type RiskTolerance = 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE';

export interface User {
  userId: number;
  username: string;
  email: string;
  token: string;
}

export interface Portfolio {
  id: number;
  name: string;
  description?: string;
  riskTolerance: RiskTolerance;
  positionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Position {
  id: number;
  ticker: string;
  companyName?: string;
  shares: number;
  targetWeight: number;
  avgCost?: number;
  currentPrice?: number;
  currentValue?: number;
  currentWeight?: number;
  driftPct?: number;
  volatility?: number;
  dailyChangePct?: number;
}

export interface RebalanceRecommendation {
  ticker: string;
  companyName?: string;
  action: 'BUY' | 'SELL';
  currentWeight: number;
  targetWeight: number;
  driftPct: number;
  tradeAmountUsd: number;
  tradeShares: number;
  currentPrice: number;
  volatility?: number;
  urgentRebalance: boolean;
}

export interface PositionDrift {
  ticker: string;
  currentWeight: number;
  targetWeight: number;
  driftPct: number;
  exceedsThreshold: boolean;
}

export interface DriftReport {
  portfolioId: number;
  portfolioName: string;
  totalValue: number;
  overallDriftPct: number;
  rebalanceNeeded: boolean;
  riskTolerance: RiskTolerance;
  driftThreshold: number;
  positions: PositionDrift[];
}
