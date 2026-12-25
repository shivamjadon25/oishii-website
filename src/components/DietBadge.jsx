export default function DietBadge({ showLabel = false }) {
  return (
    <span className="inline-flex items-center gap-1.5" title="Pure Veg">
      <span className="inline-flex h-4 w-4 items-center justify-center rounded-[3px] border-[1.5px] border-matcha bg-white">
        <span className="h-2 w-2 rounded-full bg-matcha" />
      </span>
      {showLabel && <span className="text-xs font-medium text-matcha">Pure Veg</span>}
    </span>
  );
}
