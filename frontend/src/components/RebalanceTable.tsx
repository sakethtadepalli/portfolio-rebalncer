import type { RebalanceRecommendation } from '../types';
import VolatilityBadge from './VolatilityBadge';
import { AlertTriangle } from 'lucide-react';

interface Props {
  recommendations: RebalanceRecommendation[];
}

export default function RebalanceTable({ recommendations }: Props) {
  if (recommendations.length === 0) {
    return <p className="text-gray-500 text-sm">No recommendations available.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-800 text-gray-400 text-xs uppercase tracking-wider">
            <th className="text-left py-2 pr-4">Ticker</th>
            <th className="text-left py-2 pr-4">Action</th>
            <th className="text-right py-2 pr-4">Amount (USD)</th>
            <th className="text-right py-2 pr-4">Shares</th>
            <th className="text-right py-2 pr-4">Price</th>
            <th className="text-right py-2 pr-4">Drift</th>
            <th className="text-right py-2">Volatility</th>
          </tr>
        </thead>
        <tbody>
          {recommendations.map((r) => (
            <tr
              key={r.ticker}
              className={`border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors ${
                r.urgentRebalance ? 'bg-red-950/10' : ''
              }`}
            >
              <td className="py-3 pr-4 font-semibold text-white">
                <div className="flex items-center gap-1.5">
                  {r.urgentRebalance && <AlertTriangle className="w-3.5 h-3.5 text-red-400" />}
                  {r.ticker}
                  {r.companyName && (
                    <span className="text-gray-500 font-normal text-xs">{r.companyName}</span>
                  )}
                </div>
              </td>
              <td className="py-3 pr-4">
                <span className={r.action === 'BUY' ? 'badge-green' : 'badge-red'}>
                  {r.action}
                </span>
              </td>
              <td className="py-3 pr-4 text-right font-mono">
                ${r.tradeAmountUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </td>
              <td className="py-3 pr-4 text-right font-mono text-gray-300">
                {r.tradeShares.toFixed(4)}
              </td>
              <td className="py-3 pr-4 text-right font-mono text-gray-300">
                ${r.currentPrice.toFixed(2)}
              </td>
              <td className={`py-3 pr-4 text-right font-mono ${r.urgentRebalance ? 'text-red-400' : 'text-yellow-400'}`}>
                {r.driftPct.toFixed(1)}%
              </td>
              <td className="py-3 text-right">
                <VolatilityBadge volatility={r.volatility} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
