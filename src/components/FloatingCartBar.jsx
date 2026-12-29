import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/format';

export default function FloatingCartBar() {
  const { cartCount, cartSubtotal } = useStore();
  if (cartCount === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[74px] z-30 flex justify-center px-3.5 pb-[env(safe-area-inset-bottom)] sm:bottom-6 sm:px-4">
      <Link
        to="/checkout"
        className="animate-bar-up pointer-events-auto group flex w-full max-w-md items-center justify-between rounded-2xl bg-ink px-4 py-3 text-paper shadow-lift transition-all duration-200 ease-spring hover:bg-vermilion hover:text-white active:scale-[0.98] sm:px-5 sm:py-3.5"
      >
        <div className="flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-paper/15 group-hover:bg-white/15">
            <ShoppingBag className="h-4 w-4" />
            <span
              key={cartCount}
              className="animate-pop tabular-nums absolute -right-1.5 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-vermilion px-1 text-[10px] font-bold text-white ring-2 ring-ink group-hover:bg-white group-hover:text-vermilion group-hover:ring-vermilion"
            >
              {cartCount}
            </span>
          </div>
          <div className="leading-tight">
            <div className="tabular-nums text-sm font-bold tracking-tight">
              {formatINR(cartSubtotal)}
            </div>
            <div className="text-[11px] opacity-75">
              {cartCount} {cartCount === 1 ? 'item' : 'items'} in your bag
            </div>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
          Checkout
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </span>
      </Link>
    </div>
  );
}
