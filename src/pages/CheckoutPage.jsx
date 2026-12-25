import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bike,
  Info,
  Loader2,
  MapPin,
  Minus,
  Pencil,
  Phone,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
} from 'lucide-react';
import AddressFormModal from '../components/AddressFormModal';
import DietBadge from '../components/DietBadge';
import { useStore } from '../context/StoreContext';
import { placeOrder } from '../lib/api';
import { formatINR } from '../lib/format';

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

  const deliveryFee = 0;
  const total = cartSubtotal + (fulfillment === 'pickup' ? 0 : deliveryFee);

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
    const activeCity = settings?.serviceCities?.[0];

    if (!cleanName || cleanPhone.replace(/\D/g, '').length < 10) {
      setError('Please enter your name and a valid delivery phone number.');
      return;
    }

    if (fulfillment === 'delivery' && !selectedAddress) {
      setError('Please add or select a delivery address.');
      return;
    }

    if (!isOpenNow) {
      setError('The kitchen is currently closed. Please order during operating hours.');
      return;
    }

    if (hasUnavailableItem) {
      setError('Please remove sold-out items from your cart before placing the order.');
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
        fulfillment,
        // Offline payment only — keep COD for existing backend/owner-app schema
        paymentMethod: 'COD',
        deliveryFee: 0,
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
      <main className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-line/60 text-muted">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-bold text-ink">Your cart is empty</h1>
        <p className="mt-2 text-sm text-muted">
          Add something delicious from our menu to get started.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-vermilion px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-vermilion-dark"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse Menu
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-3.5 pb-28 pt-4 sm:px-6 sm:pb-16 sm:pt-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to menu
      </Link>

      <h1 className="mt-2 font-display text-2xl font-bold text-ink sm:mt-3 sm:text-3xl">
        Checkout
      </h1>

      <div className="mt-4 grid gap-4 sm:mt-6 sm:gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Left: Cart Items & Bill */}
        <section className="space-y-4">
          <div className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:rounded-3xl sm:p-6">
            <h2 className="font-display text-lg font-bold text-ink">Your Order</h2>

            <div className="mt-4 divide-y divide-line">
              {cart.map((item) => {
                const live = dishMap.get(item.dishId);
                const soldOut = live && !live.inStock;
                return (
                  <div
                    key={`${item.dishId}::${item.notes || ''}`}
                    className="flex items-start justify-between gap-3 py-4 first:pt-1 last:pb-1"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <DietBadge type={item.dietType} />
                        <span className="truncate font-semibold text-ink">{item.name}</span>
                      </div>
                      {item.notes && (
                        <p className="mt-1 text-xs italic text-muted">Note: {item.notes}</p>
                      )}
                      {soldOut && (
                        <p className="mt-1 text-xs font-semibold text-red-700">
                          Currently sold out — please remove to continue.
                        </p>
                      )}
                      <div className="mt-1.5 text-sm font-medium text-muted">
                        {formatINR(item.unitPrice)} each
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <span className="text-sm font-bold text-ink">
                        {formatINR(item.unitPrice * item.qty)}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center rounded-full border border-line bg-paper">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartItemQty(item.dishId, item.notes || '', -1)
                            }
                            className="flex h-7 w-7 items-center justify-center text-ink hover:text-vermilion"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[20px] text-center text-xs font-bold">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartItemQty(item.dishId, item.notes || '', 1)
                            }
                            className="flex h-7 w-7 items-center justify-center text-ink hover:text-vermilion"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeCartItem(item.dishId, item.notes || '')}
                          className="rounded-full p-1.5 text-muted hover:bg-red-50 hover:text-red-700"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:rounded-3xl sm:p-6">
            <h2 className="font-display text-lg font-bold text-ink">Bill Summary</h2>
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-muted">
                <span>Item subtotal</span>
                <span className="font-medium text-ink">{formatINR(cartSubtotal)}</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>{fulfillment === 'pickup' ? 'Self pickup' : 'Delivery fee'}</span>
                <span className="font-medium text-matcha">Free</span>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-base font-bold text-ink">
                <span>Total to pay</span>
                <span>{formatINR(total)}</span>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-line bg-paper px-3.5 py-3 text-xs leading-relaxed text-muted">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-vermilion" />
              <span>
                <strong className="text-ink">Offline payment only.</strong> No online
                payment is required on this website — please pay when your order is{' '}
                {fulfillment === 'pickup' ? 'picked up' : 'delivered'}.
              </span>
            </div>
          </div>
        </section>

        {/* Right: Delivery Details & Saved Addresses */}
        <section>
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:rounded-3xl sm:p-6"
          >
            <h2 className="font-display text-lg font-bold text-ink">Delivery Details</h2>

            {/* Fulfillment Toggle */}
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-paper p-1.5">
              <button
                type="button"
                onClick={() => setFulfillment('delivery')}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
                  fulfillment === 'delivery'
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <Bike className="h-4 w-4" />
                Delivery
              </button>
              <button
                type="button"
                onClick={() => setFulfillment('pickup')}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
                  fulfillment === 'pickup'
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <Store className="h-4 w-4" />
                Pickup
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="name" className="block text-xs font-semibold text-muted">
                  Recipient Name
                </label>
                <input
                  id="name"
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="delivery-phone"
                  className="block text-xs font-semibold text-muted"
                >
                  Delivery Phone Number
                </label>
                <input
                  id="delivery-phone"
                  type="tel"
                  required
                  value={deliveryPhone}
                  onChange={(e) => setDeliveryPhone(e.target.value)}
                  placeholder="Phone number for this order"
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
                />
              </div>

              {fulfillment === 'delivery' ? (
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted">
                      Delivery Address
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAddr(null);
                        setAddrModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-vermilion hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add New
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
                      <span className="mt-1.5 text-sm font-semibold text-ink">
                        Add delivery address
                      </span>
                      <span className="text-xs text-muted">
                        Saved to your account for faster checkout
                      </span>
                    </button>
                  ) : (
                    <div className="mt-2 space-y-2.5">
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
                                    className={`h-3.5 w-3.5 rounded-full border-2 ${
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
                                className="rounded-full p-1.5 text-muted hover:bg-white hover:text-ink"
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
                <div className="rounded-2xl border border-line bg-paper px-4 py-3 text-sm text-muted">
                  <div className="text-xs font-semibold uppercase tracking-wider text-ink">
                    Pickup Location
                  </div>
                  <p className="mt-1">
                    {settings?.serviceCities?.[0]?.address ||
                      'Oishii Cloud Box Kitchen'}
                  </p>
                </div>
              )}
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !isOpenNow || hasUnavailableItem}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-vermilion py-3.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.99] hover:bg-vermilion-dark disabled:cursor-not-allowed disabled:bg-muted/40"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting
                ? 'Sending order to kitchen...'
                : !isOpenNow
                ? 'Kitchen Currently Closed'
                : `Place Order · ${formatINR(total)}`}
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
