interface Props {
  volatility?: number | null;
}

export default function VolatilityBadge({ volatility }: Props) {
  if (volatility == null) return <span className="text-gray-600 text-xs">—</span>;

  let cls = 'badge-green';
  let label = 'Low';
  if (volatility > 40) { cls = 'badge-red'; label = 'High'; }
  else if (volatility > 20) { cls = 'badge-yellow'; label = 'Med'; }

  return (
    <span className={cls} title={`${volatility.toFixed(1)}% annualized`}>
      {label} {volatility.toFixed(1)}%
    </span>
  );
}
