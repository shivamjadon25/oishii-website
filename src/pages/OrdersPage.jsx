import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ReceiptText, RotateCcw } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, formatOrderDate } from '../lib/format';

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-900',
  accepted: 'bg-sky-100 text-sky-900',
  preparing: 'bg-orange-100 text-orange-900',
  out_for_delivery: 'bg-indigo-100 text-indigo-900',
  delivered: 'bg-matcha/12 text-matcha',
  declined: 'bg-red-100 text-red-900',
};

function formatStatusLabel(status) {
  return String(status || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function OrdersPage() {
  const navigate = useNavigate();
  const { orders, ordersLoading, reorderFromOrder } = useStore();
  const [notice, setNotice] = useState('');

  function handleReorder(e, order) {
    e.preventDefault();
    e.stopPropagation();
    const { added, skipped } = reorderFromOrder(order);
    if (added === 0) {
      setNotice('None of the items from this order are currently available.');
      return;
    }
    if (skipped > 0) {
      setNotice(`Added ${added} available item(s) to bag (${skipped} currently unavailable).`);
    }
    navigate('/checkout');
  }

  return (
    <main className="mx-auto max-w-3xl px-4 pb-28 pt-5 sm:px-6 sm:pb-20 sm:pt-9">
      <div className="animate-fade-up flex flex-wrap items-end justify-between gap-2 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Orders<span className="text-vermilion">.</span>
          </h1>
          <p className="mt-1 text-sm text-muted">
            Live status updates straight from our kitchen.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-matcha">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping-soft absolute inline-flex h-full w-full rounded-full bg-matcha" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-matcha" />
          </span>
          Live sync
        </span>
      </div>

      {notice && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-950">
          {notice}
        </div>
      )}

      {ordersLoading && orders.length === 0 ? (
        <div className="mt-6 space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="skeleton-shimmer h-24 rounded-2xl" />
          ))}
        </div>
      ) : orders.length > 0 ? (
        <div className="divide-y divide-line">
          {orders.map((order, idx) => (
            <div
              key={order.id}
              style={{ animationDelay: `${Math.min(idx, 8) * 42}ms` }}
              className="animate-fade-up py-5"
            >
              <Link
                to={`/order/${encodeURIComponent(order.id)}`}
                className="group flex items-start justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="tabular-nums font-display text-lg font-extrabold text-ink transition-colors group-hover:text-vermilion">
                      #{order.id}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        STATUS_BADGE[order.status] || 'bg-paper-deep text-ink'
                      }`}
                    >
                      {formatStatusLabel(order.status)}
                    </span>
                  </div>
                  <p className="mt-1.5 truncate text-sm text-ink/80">
                    {(order.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ')}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {formatOrderDate(order.createdAt)} ·{' '}
                    {order.fulfillment === 'pickup' ? 'Pickup' : 'Delivery'}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="tabular-nums font-display text-base font-extrabold text-ink">
                    {formatINR(order.total)}
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-vermilion" />
                </div>
              </Link>

              <div className="mt-3 flex items-center justify-end">
                <button
                  type="button"
                  onClick={(e) => handleReorder(e, order)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-paper-deep px-3.5 py-1.5 text-xs font-bold text-ink transition hover:bg-ink hover:text-paper active:scale-95"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reorder
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-paper-deep text-muted">
            <ReceiptText className="h-6 w-6" />
          </div>
          <p className="mt-4 font-display text-xl font-bold text-ink">No orders yet</p>
          <p className="mt-1 text-sm text-muted">
            Once you place an order, track it live and reorder here anytime.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-vermilion px-6 py-2.5 text-sm font-bold text-white shadow-soft transition hover:bg-vermilion-dark active:scale-95"
          >
            Browse menu
          </Link>
        </div>
      )}
    </main>
  );
}
