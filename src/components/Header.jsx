import { Link, useLocation } from 'react-router-dom';
import { LogOut, ReceiptText, ShoppingBag, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import BrandLogo from './BrandLogo';

export default function Header() {
  const { cartCount, isOpenNow, settings, user, signOut } = useStore();
  const { pathname } = useLocation();
  const firstName = user?.name ? user.name.trim().split(' ')[0] : 'Account';

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-[68px] sm:px-6">
        <Link to="/" className="group flex min-w-0 items-center gap-2.5">
          <BrandLogo
            className="h-9 w-9 transition-transform duration-300 ease-spring group-hover:scale-105 sm:h-10 sm:w-10"
            rounded="rounded-xl"
          />
          <div className="min-w-0 leading-none">
            <div className="truncate font-display text-[17px] font-extrabold tracking-tight text-ink sm:text-xl">
              Oishii<span className="text-vermilion">.</span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-muted">
              <span className="relative flex h-1.5 w-1.5 shrink-0">
                {isOpenNow && (
                  <span className="animate-ping-soft absolute inline-flex h-full w-full rounded-full bg-matcha" />
                )}
                <span
                  className={`relative inline-flex h-1.5 w-1.5 rounded-full ${
                    settings ? (isOpenNow ? 'bg-matcha' : 'bg-vermilion') : 'bg-muted/40'
                  }`}
                />
              </span>
              <span className="truncate">
                {settings ? (isOpenNow ? 'Kitchen open' : 'Kitchen closed') : 'Connecting'}
              </span>
            </div>
          </div>
        </Link>

        {/* Mobile status pill */}
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:hidden ${
            settings
              ? isOpenNow
                ? 'bg-matcha/10 text-matcha'
                : 'bg-vermilion/10 text-vermilion'
              : 'bg-paper-deep text-muted'
          }`}
        >
          {settings ? (isOpenNow ? 'Open' : 'Closed') : '…'}
        </span>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 sm:flex">
          <Link
            to="/"
            className={`relative rounded-full px-3.5 py-2 text-sm font-medium transition ${
              pathname === '/' ? 'text-ink font-semibold' : 'text-muted hover:text-ink'
            }`}
          >
            Menu
            {pathname === '/' && (
              <span className="absolute inset-x-3.5 bottom-0.5 h-[2px] rounded-full bg-vermilion" />
            )}
          </Link>

          <Link
            to="/orders"
            className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition ${
              pathname === '/orders' || pathname.startsWith('/order/')
                ? 'text-ink font-semibold'
                : 'text-muted hover:text-ink'
            }`}
          >
            <ReceiptText className="h-4 w-4" />
            <span>Orders</span>
            {(pathname === '/orders' || pathname.startsWith('/order/')) && (
              <span className="absolute inset-x-3.5 bottom-0.5 h-[2px] rounded-full bg-vermilion" />
            )}
          </Link>

          <Link
            to="/account"
            className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition ${
              pathname === '/account' ? 'text-ink font-semibold' : 'text-muted hover:text-ink'
            }`}
          >
            <User className="h-4 w-4" />
            <span className="max-w-[110px] truncate">{firstName}</span>
            {pathname === '/account' && (
              <span className="absolute inset-x-3.5 bottom-0.5 h-[2px] rounded-full bg-vermilion" />
            )}
          </Link>

          <div className="mx-1.5 h-5 w-px bg-line" />

          <Link
            to="/checkout"
            className="group relative inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white transition-all duration-200 ease-spring hover:bg-vermilion active:scale-[0.96]"
          >
            <ShoppingBag className="h-4 w-4 transition-transform duration-200 group-hover:-rotate-6" />
            <span>Bag</span>
            {cartCount > 0 && (
              <span
                key={cartCount}
                className="animate-pop tabular-nums inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-bold text-ink"
              >
                {cartCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={signOut}
            title="Sign out"
            aria-label="Sign out"
            className="ml-1 inline-flex h-9 w-9 items-center justify-center rounded-full text-muted transition hover:bg-vermilion/10 hover:text-vermilion"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </nav>
      </div>
    </header>
  );
}
