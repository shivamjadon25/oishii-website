import { Clock, Minus, Plus } from 'lucide-react';
import { formatINR } from '../lib/format';
import DietBadge from './DietBadge';

export default function DishCard({ dish, qtyInCart, onQuickAdd, onUpdateQty, onOpen }) {
  const soldOut = !dish.inStock;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition hover:-translate-y-0.5 hover:shadow-soft">
      <button
        type="button"
        onClick={() => onOpen(dish)}
        className="relative aspect-[16/10] w-full overflow-hidden bg-line/40 text-left"
      >
        {dish.image ? (
          <img
            src={dish.image}
            alt={dish.name}
            loading="lazy"
            className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${
              soldOut ? 'grayscale opacity-70' : ''
            }`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm font-medium text-muted">
            Oishii Kitchen
          </div>
        )}

        <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-ink shadow-sm backdrop-blur-sm">
          <DietBadge type={dish.dietType} />
          <span className="text-muted">{dish.category}</span>
        </div>

        {soldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink/35 backdrop-blur-[1px]">
            <span className="rounded-full bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-ink shadow">
              Sold Out
            </span>
          </div>
        )}
      </button>

      <div className="flex flex-1 flex-col p-4">
        <button type="button" onClick={() => onOpen(dish)} className="text-left">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-lg font-semibold leading-snug text-ink group-hover:text-vermilion transition">
              {dish.name}
            </h3>
          </div>
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
            {dish.description || 'Freshly prepared to order in our cloud kitchen.'}
          </p>
        </button>

        <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-muted">
          <Clock className="h-3.5 w-3.5" />
          <span>{dish.prepTimeMins || 15} mins</span>
        </div>

        <div className="mt-auto flex items-center justify-between pt-4">
          <span className="text-lg font-bold text-ink">{formatINR(dish.sellingPrice)}</span>

          {soldOut ? (
            <span className="rounded-full border border-line bg-paper px-3 py-1.5 text-xs font-semibold text-muted">
              Unavailable
            </span>
          ) : qtyInCart > 0 ? (
            <div className="inline-flex items-center overflow-hidden rounded-full border border-vermilion bg-vermilion/5">
              <button
                type="button"
                onClick={() => onUpdateQty(dish.id, -1)}
                className="flex h-8 w-8 items-center justify-center text-vermilion transition hover:bg-vermilion/15"
                aria-label={`Remove one ${dish.name}`}
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[24px] text-center text-sm font-bold text-vermilion">
                {qtyInCart}
              </span>
              <button
                type="button"
                onClick={() => onQuickAdd(dish)}
                className="flex h-8 w-8 items-center justify-center text-vermilion transition hover:bg-vermilion/15"
                aria-label={`Add one more ${dish.name}`}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onQuickAdd(dish)}
              className="inline-flex items-center gap-1 rounded-full border border-vermilion bg-white px-4 py-1.5 text-sm font-semibold text-vermilion transition hover:bg-vermilion hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
