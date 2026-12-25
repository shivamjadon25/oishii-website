import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/format';

export default function FloatingCartBar() {
  const { cartCount, cartSubtotal } = useStore();
  if (cartCount === 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
      <Link
        to="/checkout"
        className="flex w-full max-w-md items-center justify-between rounded-2xl bg-ink px-5 py-3.5 text-white shadow-2xl transition hover:bg-ink/95"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-vermilion">
            <ShoppingBag className="h-4 w-4 text-white" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-bold">
              {cartCount} {cartCount === 1 ? 'item' : 'items'}
            </div>
            <div className="text-xs text-white/75">{formatINR(cartSubtotal)} subtotal</div>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
          View Cart
          <ArrowRight className="h-4 w-4" />
        </span>
      </Link>
    </div>
  );
}
