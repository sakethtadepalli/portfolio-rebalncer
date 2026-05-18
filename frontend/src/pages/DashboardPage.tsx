import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, TrendingUp, AlertTriangle, ChevronRight, Trash2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import RiskSelector from '../components/RiskSelector';
import { getPortfolios, createPortfolio, deletePortfolio } from '../services/api';
import type { Portfolio, RiskTolerance } from '../types';

const RISK_COLORS: Record<string, string> = {
  CONSERVATIVE: 'badge-blue',
  MODERATE: 'badge-yellow',
  AGGRESSIVE: 'badge-red',
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newForm, setNewForm] = useState({
    name: '',
    description: '',
    riskTolerance: 'MODERATE' as RiskTolerance,
  });
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await getPortfolios();
      setPortfolios(data);
    } catch {
      // handled by interceptor
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await createPortfolio(newForm);
      setShowCreate(false);
      setNewForm({ name: '', description: '', riskTolerance: 'MODERATE' });
      load();
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (!confirm('Delete this portfolio?')) return;
    await deletePortfolio(id);
    load();
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">My Portfolios</h1>
            <p className="text-gray-400 text-sm mt-1">
              Manage and rebalance your investment portfolios
            </p>
          </div>
          <button className="btn-primary flex items-center gap-2" onClick={() => setShowCreate(!showCreate)}>
            <Plus className="w-4 h-4" />
            New Portfolio
          </button>
        </div>

        {/* Create form */}
        {showCreate && (
          <div className="card mb-6">
            <h2 className="text-lg font-semibold mb-4">Create Portfolio</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Portfolio Name *</label>
                  <input
                    className="input"
                    placeholder="Tech Growth"
                    value={newForm.name}
                    onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="label">Description</label>
                  <input
                    className="input"
                    placeholder="Optional description"
                    value={newForm.description}
                    onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="label">Risk Tolerance</label>
                <RiskSelector
                  value={newForm.riskTolerance}
                  onChange={(v) => setNewForm({ ...newForm, riskTolerance: v })}
                />
              </div>
              <div className="flex gap-3">
                <button type="button" className="btn-secondary" onClick={() => setShowCreate(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Portfolio'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Portfolio list */}
        {loading ? (
          <div className="flex items-center justify-center h-40 text-gray-400">Loading...</div>
        ) : portfolios.length === 0 ? (
          <div className="card text-center py-16">
            <TrendingUp className="w-12 h-12 text-gray-700 mx-auto mb-4" />
            <p className="text-gray-400 text-lg font-medium">No portfolios yet</p>
            <p className="text-gray-500 text-sm mt-1">Create your first portfolio to get started</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {portfolios.map((p) => (
              <div
                key={p.id}
                className="card cursor-pointer hover:border-blue-700 hover:bg-gray-800/50 transition-all group"
                onClick={() => navigate(`/portfolio/${p.id}`)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-white text-lg truncate">{p.name}</h3>
                    {p.description && (
                      <p className="text-gray-500 text-sm mt-0.5 truncate">{p.description}</p>
                    )}
                  </div>
                  <button
                    className="opacity-0 group-hover:opacity-100 text-gray-600 hover:text-red-400 transition-all ml-2"
                    onClick={(e) => handleDelete(e, p.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-3 mb-4">
                  <span className={RISK_COLORS[p.riskTolerance]}>{p.riskTolerance}</span>
                  <span className="text-gray-500 text-xs">
                    {p.positionCount} position{p.positionCount !== 1 ? 's' : ''}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">
                    Updated {new Date(p.updatedAt).toLocaleDateString()}
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-blue-400 transition-colors" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
