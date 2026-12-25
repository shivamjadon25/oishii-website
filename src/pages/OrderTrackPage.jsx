import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { fetchTrackedOrder } from '../lib/api';
import { ORDER_STEPS, formatINR, formatOrderDate } from '../lib/format';
import { getSocket } from '../lib/socket';

export default function OrderTrackPage() {
  const { id } = useParams();
  const location = useLocation();
  const { upsertOrderLocal } = useStore();
  const initialOrder = location.state?.order?.id === id ? location.state.order : null;

  const [order, setOrder] = useState(initialOrder);
  const [loading, setLoading] = useState(!initialOrder);
  const [error, setError] = useState('');

  const loadOrder = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      setError('');
      try {
        const data = await fetchTrackedOrder(id);
        setOrder(data);
        upsertOrderLocal(data);
      } catch (err) {
        if (!silent) {
          setError(err.message || 'Order not found.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id, upsertOrderLocal]
  );

  useEffect(() => {
    loadOrder({ silent: Boolean(initialOrder) });

    const socket = getSocket();
    const joinAndSync = () => {
      socket.emit('join:order', id);
      loadOrder({ silent: true });
    };

    socket.emit('join:order', id);

    const onOrderUpdated = (updated) => {
      if (updated?.id === id) {
        setOrder(updated);
        upsertOrderLocal(updated);
      }
    };

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        loadOrder({ silent: true });
      }
    };

    socket.on('connect', joinAndSync);
    socket.on('order:updated', onOrderUpdated);
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    const interval = window.setInterval(onFocusOrVisible, 10000);

    return () => {
      socket.emit('leave:order', id);
      socket.off('connect', joinAndSync);
      socket.off('order:updated', onOrderUpdated);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      window.clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <div className="h-64 animate-pulse rounded-3xl border border-line bg-surface" />
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <XCircle className="mx-auto h-12 w-12 text-red-600" />
        <h1 className="mt-4 font-display text-2xl font-bold text-ink">Order not found</h1>
        <p className="mt-2 text-sm text-muted">
          {error || `We couldn't find an order with ID ${id}.`}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-vermilion px-5 py-2.5 text-sm font-semibold text-white hover:bg-vermilion-dark"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to menu
        </Link>
      </main>
    );
  }

  const isDeclined = order.status === 'declined';
  const currentStepIdx = ORDER_STEPS.findIndex((s) => s.key === order.status);
  const steps = ORDER_STEPS.map((s) =>
    s.key === 'out_for_delivery' && order.fulfillment === 'pickup'
      ? { ...s, label: 'Ready for Pickup', desc: 'Your order is packed and ready' }
      : s.key === 'delivered' && order.fulfillment === 'pickup'
      ? { ...s, label: 'Picked Up', desc: 'Enjoy your meal!' }
      : s
  );

  return (
    <main className="mx-auto max-w-2xl px-3.5 pb-28 pt-4 sm:px-6 sm:pb-16 sm:pt-8">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        All orders
      </Link>

      <div className="mt-3 rounded-2xl border border-line bg-surface p-4 shadow-card sm:mt-4 sm:rounded-3xl sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-vermilion">
              <span className="h-1.5 w-1.5 rounded-full bg-vermilion animate-pulse" />
              Live Order Status
            </span>
            <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
              Order #{order.id}
            </h1>
            <p className="mt-1 text-xs text-muted">{formatOrderDate(order.createdAt)}</p>
          </div>

          {!isDeclined && order.status !== 'delivered' && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-semibold text-ink">
              <Clock className="h-3.5 w-3.5 text-vermilion" />
              Est. {order.estimatedDeliveryMins || 30} mins
            </div>
          )}
        </div>

        {isDeclined ? (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4">
            <div className="flex items-center gap-2 font-semibold text-red-900">
              <XCircle className="h-5 w-5" />
              Order Declined
            </div>
            <p className="mt-1.5 text-sm text-red-800">
              {order.declineReason ||
                'Sorry, the kitchen could not accept this order right now.'}
            </p>
          </div>
        ) : (
          <ol className="mt-6 space-y-0">
            {steps.map((step, idx) => {
              const done = idx <= currentStepIdx;
              const active = idx === currentStepIdx;
              const isLast = idx === steps.length - 1;
              return (
                <li
                  key={step.key}
                  className={`relative flex items-start gap-3.5 ${isLast ? '' : 'pb-6'}`}
                >
                  {!isLast && (
                    <span
                      className={`absolute bottom-0 left-[11px] top-6 w-[2px] ${
                        idx < currentStepIdx ? 'bg-matcha' : 'bg-line'
                      }`}
                    />
                  )}
                  <span
                    className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                      done
                        ? 'border-matcha bg-matcha text-white'
                        : 'border-line bg-white text-transparent'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <div
                      className={`text-sm font-semibold ${
                        active ? 'text-ink' : done ? 'text-ink/85' : 'text-muted'
                      }`}
                    >
                      {step.label}
                      {active && (
                        <span className="ml-2 inline-block h-2 w-2 animate-pulse rounded-full bg-vermilion align-middle" />
                      )}
                    </div>
                    <p className="text-xs text-muted">{step.desc}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <div className="mt-7 rounded-2xl border border-line bg-paper p-4 text-sm">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-vermilion" />
            <div>
              <div className="font-semibold text-ink">
                {order.fulfillment === 'pickup' ? 'Pickup Order' : 'Delivery Address'}
              </div>
              <p className="mt-0.5 text-muted">{order.deliveryAddress}</p>
              <p className="mt-0.5 text-xs text-muted">
                {order.customerName} · {order.customerPhone}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Order Summary
          </h2>
          <div className="mt-3 divide-y divide-line">
            {(order.items || []).map((item, idx) => (
              <div
                key={`${item.dishId}-${idx}`}
                className="flex justify-between py-2.5 text-sm"
              >
                <div>
                  <span className="font-medium text-ink">
                    {item.qty}× {item.name}
                  </span>
                  {item.notes && (
                    <div className="text-xs italic text-muted">{item.notes}</div>
                  )}
                </div>
                <span className="font-semibold text-ink">
                  {formatINR(item.unitPrice * item.qty)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-2 flex justify-between border-t border-line pt-3 text-base font-bold text-ink">
            <span>Total</span>
            <span>{formatINR(order.total)}</span>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl bg-paper px-3.5 py-2.5 text-xs text-muted">
            <Info className="h-4 w-4 shrink-0 text-vermilion" />
            <span>
              Offline payment only — pay {formatINR(order.total)} on{' '}
              {order.fulfillment === 'pickup' ? 'pickup' : 'delivery'}.
            </span>
          </div>
        </div>
      </div>
    </main>
  );
}
