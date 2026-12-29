export default function DietBadge({ showLabel = false }) {
  return (
    <span className="inline-flex items-center gap-1.5" title="Pure Veg">
      <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border-[1.5px] border-matcha bg-surface">
        <span className="h-1.5 w-1.5 rounded-full bg-matcha" />
      </span>
      {showLabel && (
        <span className="text-xs font-semibold tracking-tight text-matcha">
          Pure Veg
        </span>
      )}
    </span>
  );
}
