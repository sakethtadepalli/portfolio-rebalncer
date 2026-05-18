import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import type { DriftReport } from '../types';

interface Props {
  report: DriftReport;
}

export default function DriftBarChart({ report }: Props) {
  const data = report.positions.map((p) => ({
    ticker: p.ticker,
    drift: parseFloat(p.driftPct.toFixed(2)),
    exceeds: p.exceedsThreshold,
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <XAxis dataKey="ticker" tick={{ fill: '#9ca3af', fontSize: 12 }} />
        <YAxis
          tickFormatter={(v) => `${v}%`}
          tick={{ fill: '#9ca3af', fontSize: 11 }}
          width={45}
        />
        <Tooltip
          formatter={(v: number) => [`${v.toFixed(2)}%`, 'Drift']}
          contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }}
          labelStyle={{ color: '#d1d5db' }}
        />
        <ReferenceLine
          y={report.driftThreshold}
          stroke="#f59e0b"
          strokeDasharray="4 2"
          label={{ value: 'Threshold', fill: '#f59e0b', fontSize: 10, position: 'right' }}
        />
        <Bar dataKey="drift" radius={[4, 4, 0, 0]}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.exceeds ? '#ef4444' : '#3b82f6'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
