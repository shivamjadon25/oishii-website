export function formatINR(amount) {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatTime12h(hhmm) {
  if (!hhmm || typeof hhmm !== 'string') return '';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr || 0);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatOrderDate(iso) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const ORDER_STEPS = [
  { key: 'pending', label: 'Order Placed', desc: 'Waiting for kitchen confirmation' },
  { key: 'accepted', label: 'Accepted', desc: 'Kitchen confirmed your order' },
  { key: 'preparing', label: 'Preparing', desc: 'Being cooked fresh right now' },
  { key: 'out_for_delivery', label: 'Out for Delivery', desc: 'On the way to your doorstep' },
  { key: 'delivered', label: 'Delivered', desc: 'Enjoy your meal!' },
];
