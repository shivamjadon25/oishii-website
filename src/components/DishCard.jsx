import { Clock, Minus, Plus } from 'lucide-react';
import { formatINR } from '../lib/format';
import DietBadge from './DietBadge';

export default function DishCard({
  dish,
  qtyInCart,
  onQuickAdd,
  onUpdateQty,
  onOpen,
  index = 0,
}) {
  const soldOut = !dish.inStock;
  const delayMs = Math.min(index, 9) * 42;

  const qtyControls = soldOut ? (
    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted/80">
      Sold out
    </span>
  ) : qtyInCart > 0 ? (
    <div className="inline-flex items-center overflow-hidden rounded-full bg-vermilion text-white shadow-sm">
      <button
        type="button"
        onClick={() => onUpdateQty(dish.id, -1)}
        className="flex h-8 w-8 items-center justify-center transition hover:bg-vermilion-dark active:scale-90"
        aria-label={`Remove one ${dish.name}`}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span
        key={qtyInCart}
        className="animate-pop tabular-nums min-w-[22px] text-center text-xs font-bold"
      >
        {qtyInCart}
      </span>
      <button
        type="button"
        onClick={() => onQuickAdd(dish)}
        className="flex h-8 w-8 items-center justify-center transition hover:bg-vermilion-dark active:scale-90"
        aria-label={`Add one more ${dish.name}`}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  ) : (
    <button
      type="button"
      onClick={() => onQuickAdd(dish)}
      className="inline-flex h-8 items-center gap-1 rounded-full border border-vermilion bg-surface px-3.5 text-xs font-bold text-vermilion shadow-sm transition-all duration-200 ease-spring hover:bg-vermilion hover:text-white active:scale-90 sm:h-9 sm:px-4 sm:text-sm"
    >
      <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
      Add
    </button>
  );

  return (
    <article
      style={{ animationDelay: `${delayMs}ms` }}
      className="animate-fade-up group flex flex-row-reverse items-stretch gap-3.5 border-b border-line/80 pb-4 pt-1 sm:flex-col sm:gap-0 sm:border-b-0 sm:pb-0 sm:pt-0"
    >
      {/* Image: clean square on mobile, edge-to-edge 4:3 frame on desktop */}
      <button
        type="button"
        onClick={() => onOpen(dish)}
        className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-paper-deep text-left sm:aspect-[4/3] sm:h-auto sm:w-full"
      >
        {dish.image ? (
          <img
            src={dish.image}
            alt={dish.name}
            loading="lazy"
            className={`h-full w-full object-cover transition-transform duration-500 ease-spring sm:group-hover:scale-105 ${
              soldOut ? 'grayscale opacity-65' : ''
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-paper-deep px-2 text-center">
            <span className="font-jp text-sm text-vermilion/60">おいしい</span>
          </div>
        )}

        {soldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-[1px]">
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-neutral-900 sm:px-3 sm:py-1">
              Sold Out
            </span>
          </div>
        )}
      </button>

      {/* Details directly on the warm canvas */}
      <div className="flex min-w-0 flex-1 flex-col sm:pt-3.5">
        <button type="button" onClick={() => onOpen(dish)} className="text-left">
          <div className="flex items-center gap-2 text-[11px] font-medium text-muted">
            <DietBadge type={dish.dietType} />
            <span className="truncate">{dish.category}</span>
            <span className="text-line">|</span>
            <span className="tabular-nums inline-flex shrink-0 items-center gap-0.5">
              <Clock className="h-3 w-3" />
              {dish.prepTimeMins || 15}m
            </span>
          </div>

          <h3 className="mt-1.5 line-clamp-2 font-display text-[17px] font-bold leading-snug tracking-tight text-ink transition-colors duration-200 sm:text-lg sm:group-hover:text-vermilion">
            {dish.name}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted sm:text-[13px]">
            {dish.description || 'Freshly prepared to order in our kitchen.'}
          </p>
        </button>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="tabular-nums font-display text-[17px] font-extrabold text-ink sm:text-lg">
            {formatINR(dish.sellingPrice)}
          </span>
          {qtyControls}
        </div>
      </div>
    </article>
  );
}
