import { useEffect, useState } from 'react';
import { Clock, Minus, Plus, X } from 'lucide-react';
import { formatINR } from '../lib/format';
import DietBadge from './DietBadge';

export default function DishModal({ dish, onClose, onAdd }) {
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    setQty(1);
    setNotes('');
  }, [dish?.id]);

  if (!dish) return null;

  const soldOut = !dish.inStock;

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-paper shadow-sheet sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/10] w-full shrink-0 bg-paper-deep">
          {dish.image ? (
            <img
              src={dish.image}
              alt={dish.name}
              className={`h-full w-full object-cover ${soldOut ? 'grayscale opacity-75' : ''}`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-jp text-2xl text-vermilion/50">
              おいしい
            </div>
          )}
          <span className="absolute left-1/2 top-2.5 h-1 w-10 -translate-x-1/2 rounded-full bg-white/80 sm:hidden" />
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-surface/95 text-ink shadow-soft transition hover:bg-surface active:scale-90"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <DietBadge type={dish.dietType} showLabel />
            <span className="tabular-nums inline-flex items-center gap-1 text-xs font-medium text-muted">
              <Clock className="h-3.5 w-3.5" />
              {dish.prepTimeMins || 15} mins prep
            </span>
          </div>

          <h2 className="mt-2.5 font-display text-2xl font-extrabold tracking-tight text-ink">
            {dish.name}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            {dish.description || 'Freshly prepared to order in our kitchen.'}
          </p>

          <div className="mt-5 border-t border-line pt-4">
            <label
              htmlFor="dish-notes"
              className="block text-xs font-semibold uppercase tracking-wider text-muted"
            >
              Kitchen note (optional)
            </label>
            <input
              id="dish-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. extra spicy, no ginger, extra chopsticks"
              maxLength={140}
              className="mt-2 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-muted/60 transition focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/15 sm:text-sm"
            />
          </div>

          <div className="mt-5 flex items-center gap-3">
            <div className="inline-flex shrink-0 items-center rounded-full border border-line bg-surface p-1">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition hover:bg-paper-deep active:scale-90"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span
                key={qty}
                className="animate-pop tabular-nums min-w-[28px] text-center text-sm font-bold"
              >
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition hover:bg-paper-deep active:scale-90"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={soldOut}
              onClick={() => {
                onAdd(dish, qty, notes);
                onClose();
              }}
              className="tabular-nums flex-1 rounded-full bg-vermilion px-4 py-3.5 text-sm font-bold text-white shadow-soft transition-all duration-200 ease-spring hover:bg-vermilion-dark active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-muted/40"
            >
              {soldOut
                ? 'Currently Sold Out'
                : `Add to bag  ·  ${formatINR(dish.sellingPrice * qty)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
