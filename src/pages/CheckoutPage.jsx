import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  Bike,
  Check,
  Copy,
  Loader2,
  MapPin,
  Minus,
  Pencil,
  Phone,
  Plus,
  ShoppingBag,
  Smartphone,
  Store,
  Trash2,
} from 'lucide-react';
import AddressFormModal from '../components/AddressFormModal';
import DietBadge from '../components/DietBadge';
import { useStore } from '../context/StoreContext';
import { placeOrder } from '../lib/api';
import { formatINR } from '../lib/format';

function computeDistanceKm(a, b) {
  if (
    !a ||
    !b ||
    typeof a.lat !== 'number' ||
    typeof a.lng !== 'number' ||
    typeof b.lat !== 'number' ||
    typeof b.lng !== 'number'
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return Number((2 * R * Math.asin(Math.sqrt(h))).toFixed(2));
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const {
    user,
    cart,
    dishMap,
    cartSubtotal,
    isOpenNow,
    settings,
    updateCartItemQty,
    removeCartItem,
    clearCart,
    createAddress,
    editAddress,
    upsertOrderLocal,
  } = useStore();

  const addresses = user?.addresses || [];
  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0] || null;

  const [fulfillment, setFulfillment] = useState('delivery');
  const [selectedAddressId, setSelectedAddressId] = useState(defaultAddr?.id || '');
  const [recipientName, setRecipientName] = useState(user?.name || '');
  const [deliveryPhone, setDeliveryPhone] = useState(
    defaultAddr?.deliveryPhone || user?.deliveryPhone || user?.phone || ''
  );

  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [editingAddr, setEditingAddr] = useState(null);

  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [upiRef, setUpiRef] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [upiNotice, setUpiNotice] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!selectedAddressId && defaultAddr?.id) {
      setSelectedAddressId(defaultAddr.id);
      setDeliveryPhone(
        defaultAddr.deliveryPhone || user?.deliveryPhone || user?.phone || ''
      );
    }
  }, [defaultAddr, selectedAddressId, user]);

  const selectedAddress =
    addresses.find((a) => a.id === selectedAddressId) || defaultAddr || null;

  const needsAddress = fulfillment === 'delivery' && !selectedAddress;

  const activeCity = settings?.serviceCities?.[0] || null;
  const deliveryRatePerKm = Math.max(0, Number(settings?.deliveryRatePerKm ?? 10) || 0);
  const minDeliveryFee = Math.max(0, Number(settings?.minDeliveryFee ?? 0) || 0);
  const upiId = String(settings?.upiId || '').trim();
  const upiName = String(settings?.upiName || 'Oishii Cloud Box').trim();

  const distanceKm =
    fulfillment === 'pickup'
      ? 0
      : computeDistanceKm(selectedAddress?.coords, activeCity);

  const deliveryFee =
    fulfillment === 'pickup'
      ? 0
      : distanceKm !== null
      ? Math.max(minDeliveryFee, Math.round(distanceKm * deliveryRatePerKm))
      : minDeliveryFee;

  const total = cartSubtotal + deliveryFee;

  const upiQuery = upiId
    ? `pa=${encodeURIComponent(upiId).replace(/%40/g, '@')}&pn=${encodeURIComponent(
        upiName
      )}&am=${total.toFixed(2)}&cu=INR&tn=${encodeURIComponent('Oishii Cloud Box Order')}`
    : '';

  const upiLink = upiQuery ? `upi://pay?${upiQuery}` : '';
  const gpayLink = upiQuery ? `tez://upi/pay?${upiQuery}` : '';
  const phonepeLink = upiQuery ? `phonepe://pay?${upiQuery}` : '';
  const paytmLink = upiQuery ? `paytmmp://pay?${upiQuery}` : '';

  const upiQrUrl = upiLink
    ? `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
        upiLink
      )}`
    : '';

  async function handleCopyUpi() {
    if (!upiId) return;
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      setUpiNotice('');
      window.setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  function handleOpenUpiApp(url, appName) {
    if (!url) return;
    setUpiNotice('');

    let appOpened = false;
    const markOpened = () => {
      appOpened = true;
    };

    const onVisibility = () => {
      if (document.hidden) markOpened();
    };

    window.addEventListener('blur', markOpened, { once: true });
    document.addEventListener('visibilitychange', onVisibility);

    window.location.href = url;

    window.setTimeout(() => {
      window.removeEventListener('blur', markOpened);
      document.removeEventListener('visibilitychange', onVisibility);
      if (!appOpened && !document.hidden) {
        setUpiNotice(
          `${appName} is not available on this device. Please scan the QR code or copy the UPI ID to pay.`
        );
      }
    }, 1500);
  }

  const hasUnavailableItem = cart.some((item) => {
    const live = dishMap.get(item.dishId);
    return live && !live.inStock;
  });

  function handleSelectAddress(addr) {
    setSelectedAddressId(addr.id);
    if (addr.deliveryPhone) {
      setDeliveryPhone(addr.deliveryPhone);
    }
  }

  async function handleSaveAddress(payload) {
    if (editingAddr) {
      await editAddress(editingAddr.id, payload);
      if (payload.deliveryPhone && editingAddr.id === selectedAddressId) {
        setDeliveryPhone(payload.deliveryPhone);
      }
    } else {
      const created = await createAddress(payload);
      if (created?.id) {
        setSelectedAddressId(created.id);
        if (created.deliveryPhone) setDeliveryPhone(created.deliveryPhone);
      }
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const cleanName = recipientName.trim();
    const cleanPhone = deliveryPhone.trim();

    if (!cleanName || cleanPhone.replace(/\D/g, '').length < 10) {
      setError('Please enter your name and a valid delivery phone number.');
      return;
    }

    if (fulfillment === 'delivery' && !selectedAddress) {
      setError('Please add or select a delivery address.');
      return;
    }

    if (paymentMethod === 'UPI' && !upiId) {
      setError('UPI is not configured yet. Please select Cash on Delivery (COD).');
      return;
    }

    if (!isOpenNow) {
      setError('The kitchen is currently closed. Please order during operating hours.');
      return;
    }

    if (hasUnavailableItem) {
      setError('Please remove sold-out items from your bag before placing the order.');
      return;
    }

    const cleanAddress =
      fulfillment === 'pickup'
        ? activeCity?.address || 'Pickup at Oishii Cloud Box Kitchen'
        : selectedAddress.landmark?.trim()
        ? `${selectedAddress.address.trim()} (Near: ${selectedAddress.landmark.trim()})`
        : selectedAddress.address.trim();

    setSubmitting(true);
    try {
      const order = await placeOrder({
        customerName: cleanName,
        customerPhone: cleanPhone,
        deliveryAddress: cleanAddress,
        ...(selectedAddress?.coords && fulfillment === 'delivery'
          ? { customerCoords: selectedAddress.coords }
          : {}),
        ...(distanceKm !== null ? { distanceKm } : {}),
        fulfillment,
        paymentMethod,
        ...(paymentMethod === 'UPI' && upiRef.trim() ? { upiRef: upiRef.trim() } : {}),
        deliveryFee,
        items: cart.map((item) => ({
          dishId: item.dishId,
          name: item.name,
          qty: item.qty,
          unitPrice: item.unitPrice,
          ...(item.notes ? { notes: item.notes } : {}),
        })),
      });

      upsertOrderLocal(order);
      clearCart();
      navigate(`/order/${encodeURIComponent(order.id)}`, { state: { order } });
    } catch (err) {
      setError(err.message || 'Could not place your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (cart.length === 0) {
    return (
      <main className="animate-fade-up mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-paper-deep text-muted">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-ink">
          Your bag is empty
        </h1>
        <p className="mt-2 text-sm text-muted">
          Add something delicious from our menu to get started.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-vermilion px-6 py-3 text-sm font-bold text-white shadow-soft transition hover:bg-vermilion-dark active:scale-95"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse menu
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 pb-28 pt-5 sm:px-6 sm:pb-20 sm:pt-9">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to menu
      </Link>

      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
        Checkout<span className="text-vermilion">.</span>
      </h1>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        {/* Left: Open itemized bag & receipt summary */}
        <section className="animate-fade-up">
          <div className="flex items-baseline justify-between border-b border-line pb-3">
            <h2 className="font-display text-lg font-bold text-ink">Your bag</h2>
            <span className="tabular-nums text-xs font-semibold text-muted">
              {cart.reduce((s, i) => s + i.qty, 0)} items
            </span>
          </div>

          <div className="divide-y divide-line">
            {cart.map((item) => {
              const live = dishMap.get(item.dishId);
              const soldOut = live && !live.inStock;
              return (
                <div
                  key={`${item.dishId}::${item.notes || ''}`}
                  className="flex items-start justify-between gap-4 py-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <DietBadge type={item.dietType} />
                      <span className="truncate font-display text-base font-bold text-ink">
                        {item.name}
                      </span>
                    </div>
                    {item.notes && (
                      <p className="mt-1 text-xs italic text-muted">Note: {item.notes}</p>
                    )}
                    {soldOut && (
                      <p className="mt-1 text-xs font-semibold text-red-700">
                        Currently sold out. Please remove to continue.
                      </p>
                    )}
                    <div className="tabular-nums mt-1 text-xs font-medium text-muted">
                      {formatINR(item.unitPrice)} each
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <span className="tabular-nums text-sm font-bold text-ink">
                      {formatINR(item.unitPrice * item.qty)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <div className="inline-flex items-center rounded-full bg-paper-deep">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartItemQty(item.dishId, item.notes || '', -1)
                          }
                          className="flex h-7 w-7 items-center justify-center text-ink transition hover:text-vermilion active:scale-90"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="tabular-nums min-w-[20px] text-center text-xs font-bold">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartItemQty(item.dishId, item.notes || '', 1)
                          }
                          className="flex h-7 w-7 items-center justify-center text-ink transition hover:text-vermilion active:scale-90"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeCartItem(item.dishId, item.notes || '')}
                        className="rounded-full p-1.5 text-muted transition hover:bg-red-50 hover:text-red-700"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Receipt-style total */}
          <div className="mt-6 rounded-2xl bg-surface p-5 shadow-card">
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-muted">
              Bill summary
            </h3>
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-muted">
                <span>Item subtotal</span>
                <span className="tabular-nums font-medium text-ink">
                  {formatINR(cartSubtotal)}
                </span>
              </div>
              <div className="flex justify-between gap-2 text-muted">
                <span>
                  {fulfillment === 'pickup' ? 'Self pickup' : 'Delivery fee'}
                  {fulfillment !== 'pickup' && distanceKm !== null && (
                    <span className="ml-1 text-[11px] opacity-80">
                      ({distanceKm} km × {formatINR(deliveryRatePerKm)}/km)
                    </span>
                  )}
                </span>
                {deliveryFee === 0 ? (
                  <span className="font-semibold text-matcha">Free</span>
                ) : (
                  <span className="tabular-nums font-medium text-ink">
                    {formatINR(deliveryFee)}
                  </span>
                )}
              </div>
              {fulfillment !== 'pickup' && distanceKm === null && deliveryRatePerKm > 0 && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300">
                  Pin your exact location on the address to calculate distance-based delivery fee.
                </p>
              )}
            </div>

            <div className="receipt-edge my-4" />

            <div className="flex justify-between text-base font-extrabold text-ink">
              <span className="font-display">Total</span>
              <span className="tabular-nums font-display text-lg">{formatINR(total)}</span>
            </div>
          </div>
        </section>

        {/* Right: Delivery Details Form */}
        <section className="animate-fade-up" style={{ animationDelay: '70ms' }}>
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl bg-surface p-5 shadow-card sm:p-6"
          >
            <h2 className="font-display text-lg font-bold text-ink">
              Delivery details
            </h2>

            {/* Gliding Segmented Toggle */}
            <div className="relative mt-4 grid grid-cols-2 rounded-full bg-paper-deep p-1">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 left-0 top-1 w-[calc(50%-4px)] rounded-full bg-ink shadow-pill transition-transform duration-300 ease-spring"
                style={{
                  transform:
                    fulfillment === 'pickup' ? 'translateX(calc(100% + 4px))' : 'translateX(4px)',
                }}
              />
              <button
                type="button"
                onClick={() => setFulfillment('delivery')}
                className={`relative z-10 flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition-colors ${
                  fulfillment === 'delivery' ? 'text-paper' : 'text-muted hover:text-ink'
                }`}
              >
                <Bike className="h-4 w-4" />
                Delivery
              </button>
              <button
                type="button"
                onClick={() => setFulfillment('pickup')}
                className={`relative z-10 flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition-colors ${
                  fulfillment === 'pickup' ? 'text-paper' : 'text-muted hover:text-ink'
                }`}
              >
                <Store className="h-4 w-4" />
                Pickup
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="name" className="block text-xs font-semibold text-muted">
                  Recipient name
                </label>
                <input
                  id="name"
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink transition focus:border-ink focus:outline-none sm:text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="delivery-phone"
                  className="block text-xs font-semibold text-muted"
                >
                  Delivery phone number
                </label>
                <input
                  id="delivery-phone"
                  type="tel"
                  required
                  value={deliveryPhone}
                  onChange={(e) => setDeliveryPhone(e.target.value)}
                  placeholder="Phone number for this order"
                  className="mt-1.5 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink transition focus:border-ink focus:outline-none sm:text-sm"
                />
              </div>

              {fulfillment === 'delivery' ? (
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted">
                      Delivery address
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAddr(null);
                        setAddrModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-vermilion hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add new
                    </button>
                  </div>

                  {addresses.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAddr(null);
                        setAddrModalOpen(true);
                      }}
                      className="mt-2 flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-paper p-5 text-center transition hover:border-vermilion"
                    >
                      <MapPin className="h-5 w-5 text-vermilion" />
                      <span className="mt-1.5 text-sm font-bold text-ink">
                        Add delivery address
                      </span>
                      <span className="text-xs text-muted">
                        Saved to your account for faster checkout
                      </span>
                    </button>
                  ) : (
                    <div className="mt-2 space-y-2">
                      {addresses.map((addr) => {
                        const selected = selectedAddress?.id === addr.id;
                        return (
                          <div
                            key={addr.id}
                            onClick={() => handleSelectAddress(addr)}
                            className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                              selected
                                ? 'border-vermilion bg-vermilion/[0.04]'
                                : 'border-line bg-paper hover:border-ink/25'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`h-3.5 w-3.5 shrink-0 rounded-full border-2 transition ${
                                      selected
                                        ? 'border-vermilion bg-vermilion shadow-[inset_0_0_0_2px_white]'
                                        : 'border-muted/50'
                                    }`}
                                  />
                                  <span className="text-sm font-bold text-ink">
                                    {addr.label}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-ink/80">
                                  {addr.address}
                                </p>
                                {addr.landmark && (
                                  <p className="mt-0.5 text-[11px] text-muted">
                                    Near: {addr.landmark}
                                  </p>
                                )}
                                {addr.deliveryPhone && (
                                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-muted">
                                    <Phone className="h-3 w-3" />
                                    {addr.deliveryPhone}
                                  </p>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingAddr(addr);
                                  setAddrModalOpen(true);
                                }}
                                className="rounded-full p-1.5 text-muted hover:bg-surface hover:text-ink"
                                aria-label="Edit address"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl bg-paper px-4 py-3.5 text-sm text-muted">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-ink">
                    Pickup location
                  </div>
                  <p className="mt-1">
                    {settings?.serviceCities?.[0]?.address || 'Oishii Cloud Box Kitchen'}
                  </p>
                </div>
              )}

              {/* Payment Method Selector */}
              <div className="border-t border-line/70 pt-4">
                <span className="block text-xs font-semibold text-muted">
                  Payment method
                </span>
                <div className="relative mt-2 grid grid-cols-2 rounded-full bg-paper-deep p-1">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-1 left-0 top-1 w-[calc(50%-4px)] rounded-full bg-ink shadow-pill transition-transform duration-300 ease-spring"
                    style={{
                      transform:
                        paymentMethod === 'UPI'
                          ? 'translateX(calc(100% + 4px))'
                          : 'translateX(4px)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('COD')}
                    className={`relative z-10 flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition-colors ${
                      paymentMethod === 'COD' ? 'text-paper' : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Banknote className="h-4 w-4" />
                    COD
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('UPI')}
                    className={`relative z-10 flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition-colors ${
                      paymentMethod === 'UPI' ? 'text-paper' : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Smartphone className="h-4 w-4" />
                    UPI
                  </button>
                </div>

                {paymentMethod === 'UPI' && (
                  <div className="mt-3 rounded-2xl border border-line bg-paper p-4">
                    {needsAddress ? (
                      <div className="text-center">
                        <MapPin className="mx-auto h-5 w-5 text-vermilion" />
                        <p className="mt-2 text-xs font-semibold text-ink">
                          Add a delivery address first
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-muted">
                          We need your delivery location to calculate the exact total before you pay via UPI.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAddr(null);
                            setAddrModalOpen(true);
                          }}
                          className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-full bg-vermilion px-4 py-2 text-xs font-bold text-white transition active:scale-95"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add delivery address
                        </button>
                      </div>
                    ) : upiId ? (
                      <>
                        <div className="flex flex-col items-center text-center">
                          <img
                            src={upiQrUrl}
                            alt={`UPI QR code for ${formatINR(total)}`}
                            className="h-40 w-40 rounded-xl border border-line bg-white p-2"
                          />
                          <p className="mt-2.5 text-xs font-medium text-muted">
                            Pay exact amount:{' '}
                            <span className="tabular-nums font-bold text-ink">
                              {formatINR(total)}
                            </span>
                          </p>
                        </div>

                        <div className="mt-3">
                          <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted">
                            Choose your UPI app
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenUpiApp(gpayLink, 'GPay')}
                              className="inline-flex items-center justify-center rounded-xl border border-line bg-surface py-2 text-xs font-bold text-ink transition hover:border-ink/40 active:scale-95"
                            >
                              GPay
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenUpiApp(phonepeLink, 'PhonePe')}
                              className="inline-flex items-center justify-center rounded-xl border border-line bg-surface py-2 text-xs font-bold text-ink transition hover:border-ink/40 active:scale-95"
                            >
                              PhonePe
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenUpiApp(paytmLink, 'Paytm')}
                              className="inline-flex items-center justify-center rounded-xl border border-line bg-surface py-2 text-xs font-bold text-ink transition hover:border-ink/40 active:scale-95"
                            >
                              Paytm
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOpenUpiApp(upiLink, 'A UPI app')}
                            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-matcha py-2.5 text-xs font-bold text-white shadow-soft transition active:scale-[0.98]"
                          >
                            <Smartphone className="h-4 w-4" />
                            Any Other UPI App · {formatINR(total)}
                          </button>
                          {upiNotice && (
                            <p className="mt-2 rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">
                              {upiNotice}
                            </p>
                          )}
                          <p className="mt-1.5 text-center text-[10px] text-muted">
                            If scanning opens WhatsApp, clear WhatsApp&apos;s default in phone Settings → Apps → WhatsApp → Open by default.
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2">
                          <div className="min-w-0">
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                              UPI ID
                            </div>
                            <div className="truncate text-xs font-bold text-ink">
                              {upiId}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={handleCopyUpi}
                            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-paper-deep px-2.5 py-1 text-[11px] font-bold text-ink transition active:scale-95"
                          >
                            {copiedUpi ? (
                              <>
                                <Check className="h-3 w-3 text-matcha" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy
                              </>
                            )}
                          </button>
                        </div>

                        <div className="mt-3">
                          <label
                            htmlFor="upi-ref"
                            className="block text-[11px] font-semibold text-muted"
                          >
                            UTR / Reference ID (optional)
                          </label>
                          <input
                            id="upi-ref"
                            type="text"
                            value={upiRef}
                            onChange={(e) => setUpiRef(e.target.value)}
                            placeholder="Last digits of transaction ID"
                            className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-ink focus:outline-none"
                          />
                        </div>

                        <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
                          After paying, tap <strong className="text-ink">Place order</strong> below. The owner will manually verify your UPI payment along with order confirmation.
                        </p>
                      </>
                    ) : (
                      <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                        UPI ID is not configured yet in the Owner App. Please choose Cash on Delivery (COD) for now.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !isOpenNow || hasUnavailableItem || needsAddress}
              className="tabular-nums mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-vermilion py-3.5 text-sm font-bold text-white shadow-soft transition-all duration-200 ease-spring hover:bg-vermilion-dark active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-muted/40"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting
                ? 'Sending to kitchen...'
                : !isOpenNow
                ? 'Kitchen currently closed'
                : needsAddress
                ? 'Add delivery address to continue'
                : `Place order  ·  ${formatINR(total)}`}
            </button>
          </form>
        </section>
      </div>

      <AddressFormModal
        open={addrModalOpen}
        initial={editingAddr}
        defaultDeliveryPhone={deliveryPhone || user?.deliveryPhone || user?.phone || ''}
        onClose={() => setAddrModalOpen(false)}
        onSave={handleSaveAddress}
      />
    </main>
  );
}
