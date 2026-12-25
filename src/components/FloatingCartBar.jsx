import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/format';

export default function FloatingCartBar() {
  const { cartCount, cartSubtotal } = useStore();
  if (cartCount === 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-[74px] z-30 flex justify-center px-3 pb-[env(safe-area-inset-bottom)] sm:bottom-5 sm:px-4">
      <Link
        to="/checkout"
        className="flex w-full max-w-md items-center justify-between rounded-2xl bg-ink px-4 py-3 text-white shadow-2xl transition active:scale-[0.99] hover:bg-ink/95 sm:px-5 sm:py-3.5"
      >
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-vermilion sm:h-9 sm:w-9">
            <ShoppingBag className="h-4 w-4 text-white" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-bold">
              {cartCount} {cartCount === 1 ? 'item' : 'items'}
            </div>
            <div className="text-[11px] text-white/75 sm:text-xs">
              {formatINR(cartSubtotal)} subtotal
            </div>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 text-sm font-semibold">
          View Cart
          <ArrowRight className="h-4 w-4" />
        </span>
      </Link>
    </div>
  );
}
