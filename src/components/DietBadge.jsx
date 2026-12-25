export default function DietBadge({ type = 'veg', showLabel = false }) {
  const config =
    type === 'non-veg'
      ? { color: 'border-red-700', dot: 'bg-red-700', label: 'Non-Veg' }
      : type === 'egg'
      ? { color: 'border-amber-600', dot: 'bg-amber-600', label: 'Egg' }
      : { color: 'border-matcha', dot: 'bg-matcha', label: 'Veg' };

  return (
    <span className="inline-flex items-center gap-1.5" title={config.label}>
      <span
        className={`inline-flex h-4 w-4 items-center justify-center rounded-[3px] border-[1.5px] bg-white ${config.color}`}
      >
        <span className={`h-2 w-2 rounded-full ${config.dot}`} />
      </span>
      {showLabel && (
        <span className="text-xs font-medium text-muted">{config.label}</span>
      )}
    </span>
  );
}
