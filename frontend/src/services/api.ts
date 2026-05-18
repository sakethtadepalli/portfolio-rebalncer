import axios from 'axios';
import type {
  Portfolio,
  Position,
  DriftReport,
  RebalanceRecommendation,
  User,
} from '../types';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT to every request if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('jwt_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// On 401, clear stored token and redirect to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('jwt_token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Auth
export const register = (data: { username: string; email: string; password: string }) =>
  api.post<User>('/auth/register', data).then((r) => r.data);

export const login = (data: { username: string; password: string }) =>
  api.post<User>('/auth/login', data).then((r) => r.data);

// Portfolios
export const getPortfolios = () =>
  api.get<Portfolio[]>('/portfolios').then((r) => r.data);

export const createPortfolio = (data: {
  name: string;
  description?: string;
  riskTolerance: string;
}) => api.post<Portfolio>('/portfolios', data).then((r) => r.data);

export const getPortfolio = (id: number) =>
  api.get<Portfolio>(`/portfolios/${id}`).then((r) => r.data);

export const updatePortfolio = (
  id: number,
  data: { name: string; description?: string; riskTolerance: string }
) => api.put<Portfolio>(`/portfolios/${id}`, data).then((r) => r.data);

export const deletePortfolio = (id: number) =>
  api.delete(`/portfolios/${id}`);

// Positions
export const getPositions = (portfolioId: number) =>
  api.get<Position[]>(`/portfolios/${portfolioId}/positions`).then((r) => r.data);

export const addPosition = (
  portfolioId: number,
  data: {
    ticker: string;
    companyName?: string;
    shares: number;
    targetWeight: number;
    avgCost?: number;
  }
) =>
  api
    .post<Position>(`/portfolios/${portfolioId}/positions`, data)
    .then((r) => r.data);

export const deletePosition = (portfolioId: number, positionId: number) =>
  api.delete(`/portfolios/${portfolioId}/positions/${positionId}`);

// Rebalancing
export const getDrift = (portfolioId: number) =>
  api.get<DriftReport>(`/portfolios/${portfolioId}/drift`).then((r) => r.data);

export const getRebalance = (portfolioId: number) =>
  api
    .get<RebalanceRecommendation[]>(`/portfolios/${portfolioId}/rebalance`)
    .then((r) => r.data);
