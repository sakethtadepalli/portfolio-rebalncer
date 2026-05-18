import { useState } from 'react';
import { X } from 'lucide-react';
import { addPosition } from '../services/api';

interface Props {
  portfolioId: number;
  onClose: () => void;
  onAdded: () => void;
}

export default function AddPositionModal({ portfolioId, onClose, onAdded }: Props) {
  const [form, setForm] = useState({
    ticker: '',
    companyName: '',
    shares: '',
    targetWeight: '',
    avgCost: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const tw = parseFloat(form.targetWeight) / 100;
    if (tw <= 0 || tw > 1) {
      setError('Target weight must be between 0 and 100%');
      return;
    }
    setLoading(true);
    try {
      await addPosition(portfolioId, {
        ticker: form.ticker.toUpperCase(),
        companyName: form.companyName || undefined,
        shares: parseFloat(form.shares),
        targetWeight: tw,
        avgCost: form.avgCost ? parseFloat(form.avgCost) : undefined,
      });
      onAdded();
      onClose();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setError(e.response?.data?.error ?? 'Failed to add position');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-md">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold">Add Position</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Ticker *</label>
              <input
                className="input uppercase"
                placeholder="AAPL"
                value={form.ticker}
                onChange={(e) => setForm({ ...form, ticker: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Company Name</label>
              <input
                className="input"
                placeholder="Apple Inc."
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Shares *</label>
              <input
                className="input"
                type="number"
                min="0.0001"
                step="0.0001"
                placeholder="10"
                value={form.shares}
                onChange={(e) => setForm({ ...form, shares: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Target Weight (%) *</label>
              <input
                className="input"
                type="number"
                min="0.01"
                max="100"
                step="0.01"
                placeholder="25"
                value={form.targetWeight}
                onChange={(e) => setForm({ ...form, targetWeight: e.target.value })}
                required
              />
            </div>
          </div>

          <div>
            <label className="label">Avg Cost Per Share</label>
            <input
              className="input"
              type="number"
              min="0"
              step="0.01"
              placeholder="150.00"
              value={form.avgCost}
              onChange={(e) => setForm({ ...form, avgCost: e.target.value })}
            />
          </div>

          {error && (
            <p className="text-red-400 text-sm bg-red-900/20 border border-red-800 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" className="btn-secondary flex-1" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={loading}>
              {loading ? 'Adding...' : 'Add Position'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
