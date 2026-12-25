import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const LABELS = ['Home', 'Work', 'Other'];

export default function AddressFormModal({
  open,
  initial,
  defaultDeliveryPhone = '',
  onClose,
  onSave,
}) {
  const [label, setLabel] = useState('Home');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [deliveryPhone, setDeliveryPhone] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setLabel(initial?.label || 'Home');
    setAddress(initial?.address || '');
    setLandmark(initial?.landmark || '');
    setDeliveryPhone(initial?.deliveryPhone || defaultDeliveryPhone || '');
    setIsDefault(Boolean(initial?.isDefault));
    setError('');
  }, [open, initial, defaultDeliveryPhone]);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!address.trim()) {
      setError('Please enter the full address.');
      return;
    }
    setBusy(true);
    try {
      await onSave({
        label,
        address: address.trim(),
        landmark: landmark.trim(),
        deliveryPhone: deliveryPhone.trim(),
        isDefault,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save address.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" />
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-ink">
            {initial ? 'Edit Address' : 'Add New Address'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-paper text-ink hover:bg-line"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <span className="block text-xs font-semibold text-muted">Save as</span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {LABELS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setLabel(item)}
                  className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                    label === item
                      ? 'border-ink bg-ink text-white'
                      : 'border-line bg-paper text-muted hover:text-ink'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="addr-text" className="block text-xs font-semibold text-muted">
              Full Address
            </label>
            <textarea
              id="addr-text"
              rows={3}
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House / flat no., building, street, area"
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="addr-landmark" className="block text-xs font-semibold text-muted">
              Landmark (optional)
            </label>
            <input
              id="addr-landmark"
              type="text"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="Near park, temple, or shop"
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="addr-phone" className="block text-xs font-semibold text-muted">
              Delivery Phone Number
            </label>
            <input
              id="addr-phone"
              type="tel"
              value={deliveryPhone}
              onChange={(e) => setDeliveryPhone(e.target.value)}
              placeholder="Phone number for this delivery"
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="h-4 w-4 rounded border-line text-vermilion focus:ring-vermilion"
            />
            <span>Set as default delivery address</span>
          </label>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-vermilion py-3.5 text-sm font-bold text-white transition hover:bg-vermilion-dark disabled:opacity-60"
          >
            {busy ? 'Saving...' : initial ? 'Update Address' : 'Save Address'}
          </button>
        </form>
      </div>
    </div>
  );
}
