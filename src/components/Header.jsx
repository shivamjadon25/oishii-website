import { Link, useLocation } from 'react-router-dom';
import { ReceiptText, ShoppingBag, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import BrandLogo from './BrandLogo';

export default function Header() {
  const { cartCount, isOpenNow, settings, user } = useStore();
  const { pathname } = useLocation();
  const firstName = user?.name ? user.name.trim().split(' ')[0] : 'Account';

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <BrandLogo className="h-9 w-9" rounded="rounded-xl" />
          <div className="leading-tight">
            <div className="font-display text-lg font-bold tracking-tight text-ink">
              Oishii Cloud Box
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isOpenNow ? 'bg-matcha' : 'bg-red-600'
                }`}
              />
              <span>
                {settings ? (isOpenNow ? 'Kitchen Open' : 'Closed Now') : 'Loading...'}
              </span>
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2.5">
          <Link
            to="/orders"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition ${
              pathname === '/orders'
                ? 'bg-ink text-white'
                : 'text-ink/80 hover:bg-line/60 hover:text-ink'
            }`}
          >
            <ReceiptText className="h-4 w-4" />
            <span className="hidden sm:inline">Orders</span>
          </Link>

          <Link
            to="/account"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition ${
              pathname === '/account'
                ? 'bg-ink text-white'
                : 'text-ink/80 hover:bg-line/60 hover:text-ink'
            }`}
          >
            <User className="h-4 w-4" />
            <span className="hidden sm:inline">{firstName}</span>
          </Link>

          <Link
            to="/checkout"
            className="relative inline-flex items-center gap-2 rounded-full bg-vermilion px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-vermilion-dark"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white px-1.5 text-xs font-bold text-vermilion">
                {cartCount}
              </span>
            )}
          </Link>
        </nav>
      </div>
    </header>
  );
}
