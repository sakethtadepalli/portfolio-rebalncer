import type { RiskTolerance } from '../types';

const OPTIONS: { value: RiskTolerance; label: string; desc: string; color: string }[] = [
  { value: 'CONSERVATIVE', label: 'Conservative', desc: '5% drift threshold', color: 'blue' },
  { value: 'MODERATE', label: 'Moderate', desc: '10% drift threshold', color: 'yellow' },
  { value: 'AGGRESSIVE', label: 'Aggressive', desc: '15% drift threshold', color: 'red' },
];

interface Props {
  value: RiskTolerance;
  onChange: (v: RiskTolerance) => void;
}

export default function RiskSelector({ value, onChange }: Props) {
  return (
    <div className="flex gap-2">
      {OPTIONS.map((o) => {
        const active = value === o.value;
        const base = 'flex-1 p-3 rounded-lg border-2 text-center cursor-pointer transition-all';
        const colMap: Record<string, string> = {
          blue: active ? 'border-blue-500 bg-blue-900/30 text-blue-300' : 'border-gray-700 hover:border-blue-700',
          yellow: active ? 'border-yellow-500 bg-yellow-900/30 text-yellow-300' : 'border-gray-700 hover:border-yellow-700',
          red: active ? 'border-red-500 bg-red-900/30 text-red-300' : 'border-gray-700 hover:border-red-700',
        };
        return (
          <div key={o.value} className={`${base} ${colMap[o.color]}`} onClick={() => onChange(o.value)}>
            <div className="font-semibold text-sm">{o.label}</div>
            <div className="text-xs text-gray-500 mt-0.5">{o.desc}</div>
          </div>
        );
      })}
    </div>
  );
}
