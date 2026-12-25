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
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-t-3xl bg-surface shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/9] w-full bg-line/40">
          {dish.image && (
            <img
              src={dish.image}
              alt={dish.name}
              className={`h-full w-full object-cover ${soldOut ? 'grayscale opacity-75' : ''}`}
            />
          )}
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-ink shadow hover:bg-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <DietBadge type={dish.dietType} showLabel />
            <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
              <Clock className="h-3.5 w-3.5" />
              {dish.prepTimeMins || 15} mins prep
            </span>
          </div>

          <h2 className="mt-2 font-display text-2xl font-bold text-ink">{dish.name}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {dish.description || 'Freshly prepared to order in our cloud kitchen.'}
          </p>

          <div className="mt-5">
            <label
              htmlFor="dish-notes"
              className="block text-xs font-semibold uppercase tracking-wider text-muted"
            >
              Special instructions (optional)
            </label>
            <input
              id="dish-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. extra spicy, no ginger, extra chopsticks"
              maxLength={140}
              className="mt-1.5 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20"
            />
          </div>

          <div className="mt-6 flex items-center gap-3">
            <div className="inline-flex items-center rounded-full border border-line bg-paper p-1">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-white"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-[32px] text-center text-sm font-bold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-white"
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
              className="flex-1 rounded-full bg-vermilion px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-vermilion-dark disabled:cursor-not-allowed disabled:bg-muted/40"
            >
              {soldOut
                ? 'Currently Sold Out'
                : `Add to Cart · ${formatINR(dish.sellingPrice * qty)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
