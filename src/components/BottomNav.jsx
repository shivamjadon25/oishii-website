import { Link, useLocation } from 'react-router-dom';
import { ReceiptText, ShoppingBag, User, UtensilsCrossed } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function BottomNav() {
  const { pathname } = useLocation();
  const { cartCount, activeOrder } = useStore();

  const items = [
    { to: '/', label: 'Menu', icon: UtensilsCrossed, match: pathname === '/' },
    {
      to: '/orders',
      label: 'Orders',
      icon: ReceiptText,
      match: pathname === '/orders' || pathname.startsWith('/order/'),
      dot: Boolean(activeOrder),
    },
    {
      to: '/checkout',
      label: 'Bag',
      icon: ShoppingBag,
      match: pathname === '/checkout',
      badge: cartCount,
    },
    { to: '/account', label: 'Account', icon: User, match: pathname === '/account' },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line/90 bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden"
    >
      <div className="grid h-16 grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition active:scale-90 ${
                item.match ? 'text-vermilion' : 'text-muted'
              }`}
            >
              <span className="relative">
                <Icon className="h-5 w-5" strokeWidth={item.match ? 2.4 : 1.8} />
                {item.badge > 0 && (
                  <span
                    key={item.badge}
                    className="animate-pop tabular-nums absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-vermilion px-1 text-[10px] font-bold leading-none text-white"
                  >
                    {item.badge}
                  </span>
                )}
                {item.dot && !item.badge && (
                  <span className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-matcha ring-2 ring-paper" />
                )}
              </span>
              <span>{item.label}</span>
              {item.match && (
                <span className="absolute top-0 h-[2.5px] w-7 rounded-full bg-vermilion" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
