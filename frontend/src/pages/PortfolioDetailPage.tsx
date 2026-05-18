import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Plus, RefreshCw, Trash2, TrendingUp,
  TrendingDown, AlertTriangle, CheckCircle,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import AllocationPieChart from '../components/AllocationPieChart';
import DriftBarChart from '../components/DriftBarChart';
import RebalanceTable from '../components/RebalanceTable';
import AddPositionModal from '../components/AddPositionModal';
import VolatilityBadge from '../components/VolatilityBadge';
import {
  getPortfolio, getPositions, deletePosition, getDrift, getRebalance,
} from '../services/api';
import type { Portfolio, Position, DriftReport, RebalanceRecommendation } from '../types';

const RISK_COLORS: Record<string, string> = {
  CONSERVATIVE: 'text-blue-400',
  MODERATE: 'text-yellow-400',
  AGGRESSIVE: 'text-red-400',
};

type Tab = 'overview' | 'drift' | 'rebalance';

export default function PortfolioDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const portfolioId = parseInt(id ?? '0');

  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [positions, setPositions] = useState<Position[]>([]);
  const [drift, setDrift] = useState<DriftReport | null>(null);
  const [recommendations, setRecommendations] = useState<RebalanceRecommendation[]>([]);
  const [tab, setTab] = useState<Tab>('overview');
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [rebalanceLoading, setRebalanceLoading] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [p, pos] = await Promise.all([
        getPortfolio(portfolioId),
        getPositions(portfolioId),
      ]);
      setPortfolio(p);
      setPositions(pos);
    } catch {
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const loadDrift = async () => {
    setRebalanceLoading(true);
    try {
      const [d, r] = await Promise.all([
        getDrift(portfolioId),
        getRebalance(portfolioId),
      ]);
      setDrift(d);
      setRecommendations(r);
    } finally {
      setRebalanceLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, [portfolioId]);

  useEffect(() => {
    if (tab === 'drift' || tab === 'rebalance') {
      loadDrift();
    }
  }, [tab]);

  const totalValue = positions.reduce((sum, p) => sum + (p.currentValue ?? 0), 0);
  const totalDailyChange = positions.reduce((sum, p) => {
    if (!p.dailyChangePct || !p.currentValue) return sum;
    return sum + (p.currentValue * (p.dailyChangePct / 100));
  }, 0);

  const handleDeletePosition = async (positionId: number) => {
    if (!confirm('Remove this position?')) return;
    await deletePosition(portfolioId, positionId);
    loadAll();
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="flex items-center justify-center h-64 text-gray-400">Loading portfolio...</div>
      </div>
    );
  }

  if (!portfolio) return null;

  const TABS: { key: Tab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'drift', label: 'Drift Analysis' },
    { key: 'rebalance', label: 'Rebalance' },
  ];

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => navigate('/')}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white">{portfolio.name}</h1>
            {portfolio.description && (
              <p className="text-gray-400 text-sm">{portfolio.description}</p>
            )}
          </div>
          <span className={`font-semibold text-sm ${RISK_COLORS[portfolio.riskTolerance]}`}>
            {portfolio.riskTolerance}
          </span>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="card">
            <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Total Value</p>
            <p className="text-2xl font-bold text-white">
              ${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="card">
            <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Day Change</p>
            <p className={`text-2xl font-bold ${totalDailyChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              <span className="flex items-center gap-1">
                {totalDailyChange >= 0
                  ? <TrendingUp className="w-5 h-5" />
                  : <TrendingDown className="w-5 h-5" />}
                ${Math.abs(totalDailyChange).toFixed(2)}
              </span>
            </p>
          </div>
          <div className="card">
            <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Positions</p>
            <p className="text-2xl font-bold text-white">{positions.length}</p>
          </div>
          <div className="card">
            <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Rebalance Status</p>
            {drift ? (
              drift.rebalanceNeeded ? (
                <div className="flex items-center gap-1.5 text-red-400">
                  <AlertTriangle className="w-5 h-5" />
                  <span className="font-semibold">Needed</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-green-400">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-semibold">Balanced</span>
                </div>
              )
            ) : (
              <span className="text-gray-500 text-sm">Check drift tab</span>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-gray-900 border border-gray-800 rounded-lg p-1 w-fit">
          {TABS.map((t) => (
            <button
              key={t.key}
              className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${
                tab === t.key ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-gray-200'
              }`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {tab === 'overview' && (
          <div className="space-y-6">
            {/* Positions table */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-lg">Positions</h2>
                <button
                  className="btn-primary flex items-center gap-2 text-sm py-1.5"
                  onClick={() => setShowAddModal(true)}
                >
                  <Plus className="w-4 h-4" />
                  Add Position
                </button>
              </div>

              {positions.length === 0 ? (
                <p className="text-gray-500 text-sm py-8 text-center">
                  No positions yet. Add your first stock.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-800 text-gray-400 text-xs uppercase tracking-wider">
                        <th className="text-left py-2 pr-4">Ticker</th>
                        <th className="text-right py-2 pr-4">Shares</th>
                        <th className="text-right py-2 pr-4">Price</th>
                        <th className="text-right py-2 pr-4">Value</th>
                        <th className="text-right py-2 pr-4">Current %</th>
                        <th className="text-right py-2 pr-4">Target %</th>
                        <th className="text-right py-2 pr-4">Drift</th>
                        <th className="text-right py-2 pr-4">Day Chg</th>
                        <th className="text-right py-2 pr-4">Volatility</th>
                        <th className="py-2"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {positions.map((pos) => (
                        <tr key={pos.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-white">{pos.ticker}</div>
                            {pos.companyName && (
                              <div className="text-gray-500 text-xs">{pos.companyName}</div>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono text-gray-300">
                            {Number(pos.shares).toLocaleString()}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono">
                            {pos.currentPrice != null
                              ? `$${Number(pos.currentPrice).toFixed(2)}`
                              : '—'}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono">
                            {pos.currentValue != null
                              ? `$${Number(pos.currentValue).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                              : '—'}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono text-gray-300">
                            {pos.currentWeight != null
                              ? `${(Number(pos.currentWeight) * 100).toFixed(1)}%`
                              : '—'}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono text-gray-300">
                            {(Number(pos.targetWeight) * 100).toFixed(1)}%
                          </td>
                          <td className={`py-3 pr-4 text-right font-mono ${
                            pos.driftPct != null && Number(pos.driftPct) > 10
                              ? 'text-red-400'
                              : 'text-yellow-400'
                          }`}>
                            {pos.driftPct != null ? `${Number(pos.driftPct).toFixed(1)}%` : '—'}
                          </td>
                          <td className={`py-3 pr-4 text-right font-mono ${
                            pos.dailyChangePct != null && Number(pos.dailyChangePct) >= 0
                              ? 'text-green-400'
                              : 'text-red-400'
                          }`}>
                            {pos.dailyChangePct != null
                              ? `${Number(pos.dailyChangePct) >= 0 ? '+' : ''}${Number(pos.dailyChangePct).toFixed(2)}%`
                              : '—'}
                          </td>
                          <td className="py-3 pr-4 text-right">
                            <VolatilityBadge volatility={pos.volatility != null ? Number(pos.volatility) : null} />
                          </td>
                          <td className="py-3">
                            <button
                              className="text-gray-600 hover:text-red-400 transition-colors"
                              onClick={() => handleDeletePosition(pos.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Allocation charts */}
            {positions.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="card">
                  <h3 className="font-semibold mb-4 text-gray-300">Current Allocation</h3>
                  <AllocationPieChart positions={positions} mode="current" />
                </div>
                <div className="card">
                  <h3 className="font-semibold mb-4 text-gray-300">Target Allocation</h3>
                  <AllocationPieChart positions={positions} mode="target" />
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'drift' && (
          <div className="space-y-6">
            {rebalanceLoading ? (
              <div className="flex items-center justify-center h-40 text-gray-400">
                <RefreshCw className="w-5 h-5 animate-spin mr-2" />
                Fetching live data...
              </div>
            ) : drift ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="card">
                    <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Portfolio Value</p>
                    <p className="text-2xl font-bold text-white">
                      ${Number(drift.totalValue).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="card">
                    <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Avg Drift</p>
                    <p className="text-2xl font-bold text-yellow-400">
                      {Number(drift.overallDriftPct).toFixed(1)}%
                    </p>
                  </div>
                  <div className="card">
                    <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Status</p>
                    {drift.rebalanceNeeded ? (
                      <div className="flex items-center gap-2 text-red-400">
                        <AlertTriangle className="w-5 h-5" />
                        <span className="font-bold">Rebalance Needed</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-green-400">
                        <CheckCircle className="w-5 h-5" />
                        <span className="font-bold">On Target</span>
                      </div>
                    )}
                    <p className="text-gray-500 text-xs mt-1">
                      Threshold: {drift.driftThreshold.toFixed(0)}%
                    </p>
                  </div>
                </div>

                <div className="card">
                  <h3 className="font-semibold mb-4">Drift by Position</h3>
                  <DriftBarChart report={drift} />
                </div>

                <div className="card">
                  <h3 className="font-semibold mb-4">Position Details</h3>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-800 text-gray-400 text-xs uppercase tracking-wider">
                        <th className="text-left py-2 pr-4">Ticker</th>
                        <th className="text-right py-2 pr-4">Current %</th>
                        <th className="text-right py-2 pr-4">Target %</th>
                        <th className="text-right py-2 pr-4">Drift</th>
                        <th className="text-right py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {drift.positions.map((p) => (
                        <tr key={p.ticker} className="border-b border-gray-800/50">
                          <td className="py-3 pr-4 font-semibold text-white">{p.ticker}</td>
                          <td className="py-3 pr-4 text-right font-mono text-gray-300">
                            {(Number(p.currentWeight) * 100).toFixed(1)}%
                          </td>
                          <td className="py-3 pr-4 text-right font-mono text-gray-300">
                            {(Number(p.targetWeight) * 100).toFixed(1)}%
                          </td>
                          <td className={`py-3 pr-4 text-right font-mono ${
                            p.exceedsThreshold ? 'text-red-400' : 'text-green-400'
                          }`}>
                            {Number(p.driftPct).toFixed(1)}%
                          </td>
                          <td className="py-3 text-right">
                            {p.exceedsThreshold
                              ? <span className="badge-red">Exceeds</span>
                              : <span className="badge-green">OK</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <p className="text-gray-500 text-sm">Could not load drift data.</p>
            )}
          </div>
        )}

        {tab === 'rebalance' && (
          <div className="space-y-6">
            {rebalanceLoading ? (
              <div className="flex items-center justify-center h-40 text-gray-400">
                <RefreshCw className="w-5 h-5 animate-spin mr-2" />
                Calculating recommendations...
              </div>
            ) : (
              <>
                {drift?.rebalanceNeeded && (
                  <div className="bg-red-900/20 border border-red-800 rounded-lg p-4 flex items-center gap-3">
                    <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
                    <p className="text-red-300 text-sm">
                      Your portfolio drift exceeds the {portfolio.riskTolerance.toLowerCase()} threshold.
                      Consider executing the rebalance trades below.
                    </p>
                  </div>
                )}
                <div className="card">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-bold text-lg">Trade Recommendations</h2>
                    <button
                      className="btn-secondary flex items-center gap-2 text-sm py-1.5"
                      onClick={loadDrift}
                    >
                      <RefreshCw className="w-4 h-4" />
                      Refresh
                    </button>
                  </div>
                  <RebalanceTable recommendations={recommendations} />
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {showAddModal && (
        <AddPositionModal
          portfolioId={portfolioId}
          onClose={() => setShowAddModal(false)}
          onAdded={loadAll}
        />
      )}
    </div>
  );
}
