import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ReceiptText, RotateCcw } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, formatOrderDate } from '../lib/format';

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-900',
  accepted: 'bg-blue-100 text-blue-900',
  preparing: 'bg-orange-100 text-orange-900',
  out_for_delivery: 'bg-indigo-100 text-indigo-900',
  delivered: 'bg-emerald-100 text-emerald-900',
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
      setNotice(`Added ${added} available item(s) to cart (${skipped} currently unavailable).`);
    }
    navigate('/checkout');
  }

  return (
    <main className="mx-auto max-w-3xl px-3.5 pb-28 pt-4 sm:px-6 sm:pb-16 sm:pt-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            Order History
          </h1>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            Updates automatically as the kitchen progresses your orders.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-matcha/10 px-3 py-1 text-[11px] font-semibold text-matcha">
          <span className="h-1.5 w-1.5 rounded-full bg-matcha animate-pulse" />
          Live Sync
        </span>
      </div>

      {notice && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-950">
          {notice}
        </div>
      )}

      {ordersLoading && orders.length === 0 ? (
        <div className="mt-6 space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 animate-pulse rounded-2xl border border-line bg-surface"
            />
          ))}
        </div>
      ) : orders.length > 0 ? (
        <div className="mt-6 space-y-3">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-line bg-surface p-4 shadow-card transition hover:shadow-soft sm:p-5"
            >
              <Link
                to={`/order/${encodeURIComponent(order.id)}`}
                className="flex items-start justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold text-ink">
                      #{order.id}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        STATUS_BADGE[order.status] || 'bg-line text-ink'
                      }`}
                    >
                      {formatStatusLabel(order.status)}
                    </span>
                  </div>
                  <p className="mt-1.5 truncate text-xs text-muted">
                    {(order.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ')}
                  </p>
                  <p className="mt-1 text-xs text-muted">{formatOrderDate(order.createdAt)}</p>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-bold text-ink">
                    {formatINR(order.total)}
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted" />
                </div>
              </Link>

              <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-3">
                <span className="text-[11px] font-medium text-muted">
                  {order.fulfillment === 'pickup' ? 'Pickup' : 'Delivery'} · Offline payment
                </span>
                <button
                  type="button"
                  onClick={(e) => handleReorder(e, order)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-vermilion/40 bg-vermilion/5 px-3 py-1 text-xs font-semibold text-vermilion transition hover:bg-vermilion hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reorder
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-line bg-surface p-10 text-center">
          <ReceiptText className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-3 font-display text-lg font-semibold text-ink">
            No orders yet
          </p>
          <p className="mt-1 text-sm text-muted">
            Once you place an order, you can track it live and reorder here anytime.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-vermilion px-5 py-2.5 text-sm font-semibold text-white hover:bg-vermilion-dark"
          >
            Browse Menu
          </Link>
        </div>
      )}
    </main>
  );
}
