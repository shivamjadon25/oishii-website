import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, MapPin, XCircle } from 'lucide-react';
import BucketLoader from '../components/BucketLoader';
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
      <main className="mx-auto flex max-w-2xl items-center justify-center px-4 py-24">
        <BucketLoader size={76} label="Loading order status" />
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <XCircle className="mx-auto h-12 w-12 text-vermilion" />
        <h1 className="mt-4 font-display text-2xl font-extrabold text-ink">
          Order not found
        </h1>
        <p className="mt-2 text-sm text-muted">
          {error || `We couldn't find an order with ID ${id}.`}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-vermilion px-5 py-2.5 text-sm font-bold text-white hover:bg-vermilion-dark"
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
      ? { ...s, label: 'Ready for pickup', desc: 'Your order is packed and ready' }
      : s.key === 'delivered' && order.fulfillment === 'pickup'
      ? { ...s, label: 'Picked up', desc: 'Enjoy your meal!' }
      : s
  );

  return (
    <main className="mx-auto max-w-2xl px-4 pb-28 pt-5 sm:px-6 sm:pb-20 sm:pt-9">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        All orders
      </Link>

      <div className="animate-fade-up mt-4 rounded-3xl bg-surface p-5 shadow-card sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-vermilion">
              <span className="relative flex h-2 w-2">
                {!isDeclined && order.status !== 'delivered' && (
                  <span className="animate-ping-soft absolute inline-flex h-full w-full rounded-full bg-vermilion" />
                )}
                <span className="relative inline-flex h-2 w-2 rounded-full bg-vermilion" />
              </span>
              Live order status
            </span>
            <h1 className="tabular-nums mt-1.5 font-display text-3xl font-extrabold tracking-tight text-ink">
              Order #{order.id}
            </h1>
            <p className="mt-1 text-xs text-muted">{formatOrderDate(order.createdAt)}</p>
          </div>

          {!isDeclined && order.status !== 'delivered' && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-paper-deep px-3.5 py-2 text-xs font-bold text-ink">
              <Clock className="h-3.5 w-3.5 text-vermilion" />
              <span className="tabular-nums">
                Est. {order.estimatedDeliveryMins || 30}m
              </span>
            </div>
          )}
        </div>

        {isDeclined ? (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4">
            <div className="flex items-center gap-2 font-bold text-red-900">
              <XCircle className="h-5 w-5" />
              Order declined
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
                  className={`relative flex items-start gap-4 ${isLast ? '' : 'pb-6'}`}
                >
                  {!isLast && (
                    <span
                      className={`absolute bottom-0 left-[11px] top-6 w-[2px] ${
                        idx < currentStepIdx
                          ? 'animate-progress-line bg-matcha'
                          : 'bg-line'
                      }`}
                    />
                  )}
                  <span
                    className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                      done
                        ? 'border-matcha bg-matcha text-white'
                        : 'border-line bg-surface text-transparent'
                    }`}
                  >
                    {active && (
                      <span className="animate-ping-soft absolute inset-0 rounded-full bg-matcha" />
                    )}
                    <CheckCircle2 className="relative h-3.5 w-3.5" />
                  </span>
                  <div>
                    <div
                      className={`font-display text-sm font-bold ${
                        active ? 'text-ink' : done ? 'text-ink/85' : 'text-muted'
                      }`}
                    >
                      {step.label}
                    </div>
                    <p className="text-xs text-muted">{step.desc}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <div className="mt-7 rounded-2xl bg-paper p-4 text-sm">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-vermilion" />
            <div>
              <div className="font-bold text-ink">
                {order.fulfillment === 'pickup' ? 'Pickup location' : 'Delivery address'}
              </div>
              <p className="mt-0.5 text-muted">{order.deliveryAddress}</p>
              <p className="mt-1 text-xs text-muted">
                {order.customerName} · {order.customerPhone}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-7">
          <h2 className="text-[11px] font-bold uppercase tracking-widest text-muted">
            Order summary
          </h2>
          <div className="mt-3 divide-y divide-line">
            {(order.items || []).map((item, idx) => (
              <div
                key={`${item.dishId}-${idx}`}
                className="flex justify-between py-2.5 text-sm"
              >
                <div>
                  <span className="font-medium text-ink">
                    <span className="tabular-nums font-bold">{item.qty}×</span> {item.name}
                  </span>
                  {item.notes && (
                    <div className="text-xs italic text-muted">{item.notes}</div>
                  )}
                </div>
                <span className="tabular-nums font-semibold text-ink">
                  {formatINR(item.unitPrice * item.qty)}
                </span>
              </div>
            ))}
          </div>

          <div className="receipt-edge my-3" />

          <div className="flex justify-between text-base font-extrabold text-ink">
            <span className="font-display">Total</span>
            <span className="tabular-nums font-display text-lg">
              {formatINR(order.total)}
            </span>
          </div>
        </div>
      </div>
    </main>
  );
}
