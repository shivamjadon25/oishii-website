import { Clock, Minus, Plus } from 'lucide-react';
import { formatINR } from '../lib/format';
import DietBadge from './DietBadge';

export default function DishCard({ dish, qtyInCart, onQuickAdd, onUpdateQty, onOpen }) {
  const soldOut = !dish.inStock;

  const qtyControls = soldOut ? (
    <span className="rounded-full border border-line bg-paper px-3 py-1 text-[11px] font-semibold text-muted">
      Sold Out
    </span>
  ) : qtyInCart > 0 ? (
    <div className="inline-flex items-center overflow-hidden rounded-full border border-vermilion bg-vermilion/5">
      <button
        type="button"
        onClick={() => onUpdateQty(dish.id, -1)}
        className="flex h-8 w-8 items-center justify-center text-vermilion transition active:bg-vermilion/20 hover:bg-vermilion/15"
        aria-label={`Remove one ${dish.name}`}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="min-w-[22px] text-center text-sm font-bold text-vermilion">
        {qtyInCart}
      </span>
      <button
        type="button"
        onClick={() => onQuickAdd(dish)}
        className="flex h-8 w-8 items-center justify-center text-vermilion transition active:bg-vermilion/20 hover:bg-vermilion/15"
        aria-label={`Add one more ${dish.name}`}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  ) : (
    <button
      type="button"
      onClick={() => onQuickAdd(dish)}
      className="inline-flex h-8 items-center gap-1 rounded-full border border-vermilion bg-white px-3.5 text-xs font-bold text-vermilion shadow-sm transition active:scale-95 hover:bg-vermilion hover:text-white sm:px-4 sm:text-sm"
    >
      <Plus className="h-3.5 w-3.5" />
      Add
    </button>
  );

  return (
    <article className="animate-fade-up group flex flex-row-reverse items-stretch gap-3 overflow-hidden rounded-2xl border border-line bg-surface p-3 shadow-card transition sm:flex-col sm:gap-0 sm:p-0 sm:hover:-translate-y-0.5 sm:hover:shadow-soft">
      {/* Image: compact square on mobile, full 16:10 banner on tablet/desktop */}
      <button
        type="button"
        onClick={() => onOpen(dish)}
        className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-line/40 text-left sm:aspect-[16/10] sm:h-auto sm:w-full sm:rounded-none"
      >
        {dish.image ? (
          <img
            src={dish.image}
            alt={dish.name}
            loading="lazy"
            className={`h-full w-full object-cover transition duration-300 sm:group-hover:scale-105 ${
              soldOut ? 'grayscale opacity-70' : ''
            }`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center px-2 text-center text-xs font-medium text-muted">
            Oishii Kitchen
          </div>
        )}

        {/* Desktop floating badge */}
        <div className="absolute left-3 top-3 hidden items-center gap-2 rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-ink shadow-sm backdrop-blur-sm sm:flex">
          <DietBadge type={dish.dietType} />
          <span className="text-muted">{dish.category}</span>
        </div>

        {soldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink/40 backdrop-blur-[1px]">
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink shadow sm:px-3.5 sm:py-1 sm:text-xs">
              Sold Out
            </span>
          </div>
        )}
      </button>

      {/* Details */}
      <div className="flex min-w-0 flex-1 flex-col sm:p-4">
        <button type="button" onClick={() => onOpen(dish)} className="text-left">
          <div className="flex items-center gap-1.5 sm:hidden">
            <DietBadge type={dish.dietType} />
            <span className="text-[11px] font-medium text-muted">{dish.category}</span>
            <span className="text-muted/50">·</span>
            <span className="inline-flex items-center gap-0.5 text-[11px] text-muted">
              <Clock className="h-3 w-3" />
              {dish.prepTimeMins || 15}m
            </span>
          </div>

          <h3 className="mt-1 line-clamp-2 font-display text-base font-semibold leading-snug text-ink transition sm:mt-0 sm:text-lg sm:group-hover:text-vermilion">
            {dish.name}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted sm:mt-1.5 sm:text-sm">
            {dish.description || 'Freshly prepared to order in our cloud kitchen.'}
          </p>
        </button>

        <div className="mt-3 hidden items-center gap-1.5 text-xs font-medium text-muted sm:flex">
          <Clock className="h-3.5 w-3.5" />
          <span>{dish.prepTimeMins || 15} mins</span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-2.5 sm:pt-4">
          <span className="text-base font-bold text-ink sm:text-lg">
            {formatINR(dish.sellingPrice)}
          </span>
          {qtyControls}
        </div>
      </div>
    </article>
  );
}
