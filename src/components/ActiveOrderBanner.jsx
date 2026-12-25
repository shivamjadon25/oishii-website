import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Clock } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const LABELS = {
  pending: 'Waiting for kitchen',
  accepted: 'Order accepted',
  preparing: 'Preparing your food',
  out_for_delivery: 'On the way!',
};

export default function ActiveOrderBanner() {
  const { activeOrder } = useStore();
  const { pathname } = useLocation();

  if (!activeOrder) return null;
  if (pathname === `/order/${activeOrder.id}`) return null;

  return (
    <div className="bg-ink text-white">
      <Link
        to={`/order/${encodeURIComponent(activeOrder.id)}`}
        className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 sm:py-2.5 sm:text-sm"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-400" />
          <span className="truncate font-semibold">
            #{activeOrder.id} ·{' '}
            {LABELS[activeOrder.status] ||
              (activeOrder.fulfillment === 'pickup' ? 'Ready for pickup' : 'In progress')}
          </span>
          <span className="hidden items-center gap-1 text-white/75 sm:inline-flex">
            <Clock className="h-3.5 w-3.5" />
            Est. {activeOrder.estimatedDeliveryMins || 30}m
          </span>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-amber-300">
          Track
          <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </Link>
    </div>
  );
}
