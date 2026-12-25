import { Link, useLocation } from 'react-router-dom';
import { LogOut, ReceiptText, ShoppingBag, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import BrandLogo from './BrandLogo';

export default function Header() {
  const { cartCount, isOpenNow, settings, user, signOut } = useStore();
  const { pathname } = useLocation();
  const firstName = user?.name ? user.name.trim().split(' ')[0] : 'Account';

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6">
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <BrandLogo className="h-9 w-9 sm:h-10 sm:w-10" rounded="rounded-xl" />
          <div className="min-w-0 leading-tight">
            <div className="truncate font-display text-base font-bold tracking-tight text-ink sm:text-lg">
              Oishii Cloud Box
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  isOpenNow ? 'bg-matcha' : 'bg-red-600'
                }`}
              />
              <span className="truncate">
                {settings ? (isOpenNow ? 'Kitchen Open' : 'Closed Now') : 'Loading...'}
              </span>
            </div>
          </div>
        </Link>

        {/* Mobile status pill (nav lives in BottomNav on mobile) */}
        <div
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:hidden ${
            settings
              ? isOpenNow
                ? 'bg-matcha/10 text-matcha'
                : 'bg-red-100 text-red-700'
              : 'bg-line/70 text-muted'
          }`}
        >
          {settings ? (isOpenNow ? 'Open' : 'Closed') : '…'}
        </div>

        {/* Desktop / Tablet Nav */}
        <nav className="hidden items-center gap-2 sm:flex">
          <Link
            to="/orders"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition ${
              pathname === '/orders' || pathname.startsWith('/order/')
                ? 'bg-ink text-white'
                : 'text-ink/80 hover:bg-line/60 hover:text-ink'
            }`}
          >
            <ReceiptText className="h-4 w-4" />
            <span>Orders</span>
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
            <span className="max-w-[110px] truncate">{firstName}</span>
          </Link>

          <Link
            to="/checkout"
            className="relative inline-flex items-center gap-2 rounded-full bg-vermilion px-4 py-2 text-sm font-semibold text-white shadow-sm transition active:scale-95 hover:bg-vermilion-dark"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Cart</span>
            {cartCount > 0 && (
              <span className="animate-pop inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white px-1.5 text-xs font-bold text-vermilion">
                {cartCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={signOut}
            title="Sign out"
            aria-label="Sign out"
            className="ml-1 inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-muted transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </nav>
      </div>
    </header>
  );
}
