import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Loader2,
  LogOut,
  MapPin,
  Pencil,
  Phone,
  Plus,
  ReceiptText,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import AddressFormModal from '../components/AddressFormModal';
import { useStore } from '../context/StoreContext';

export default function AccountPage() {
  const { user, saveProfile, createAddress, editAddress, removeAddress, signOut, orders } =
    useStore();

  const [name, setName] = useState(user?.name || '');
  const [deliveryPhone, setDeliveryPhone] = useState(
    user?.deliveryPhone || user?.phone || ''
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAddr, setEditingAddr] = useState(null);

  useEffect(() => {
    setName(user?.name || '');
    setDeliveryPhone(user?.deliveryPhone || user?.phone || '');
  }, [user]);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSavedMsg('');
    setError('');
    setSaving(true);
    try {
      await saveProfile({ name: name.trim(), deliveryPhone: deliveryPhone.trim() });
      setSavedMsg('Profile updated successfully.');
    } catch (err) {
      setError(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveAddress(payload) {
    if (editingAddr) {
      await editAddress(editingAddr.id, payload);
    } else {
      await createAddress(payload);
    }
  }

  const addresses = user?.addresses || [];

  return (
    <main className="mx-auto max-w-4xl px-3.5 pb-28 pt-4 sm:px-6 sm:pb-20 sm:pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          {user?.avatar && (
            <img
              src={user.avatar}
              alt={user.name || 'Profile'}
              className="h-12 w-12 rounded-full border border-line object-cover shadow-sm"
            />
          )}
          <div>
            <h1 className="font-display text-3xl font-bold text-ink">My Account</h1>
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm text-muted">
              <ShieldCheck className="h-4 w-4 text-matcha" />
              <span>
                Signed in as{' '}
                <strong className="text-ink">{user?.email || user?.phone}</strong>
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        {/* Profile Settings */}
        <section className="space-y-4">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:rounded-3xl sm:p-6"
          >
            <h2 className="font-display text-lg font-bold text-ink">Profile Details</h2>

            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="acc-name" className="block text-xs font-semibold text-muted">
                  Full Name
                </label>
                <input
                  id="acc-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="acc-delivery-phone"
                  className="block text-xs font-semibold text-muted"
                >
                  Default Delivery Phone Number
                </label>
                <input
                  id="acc-delivery-phone"
                  type="tel"
                  value={deliveryPhone}
                  onChange={(e) => setDeliveryPhone(e.target.value)}
                  placeholder="Phone number riders should call"
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
                />
                <p className="mt-1 text-[11px] text-muted">
                  Separate from your login number — riders will call this when delivering.
                </p>
              </div>
            </div>

            {savedMsg && (
              <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-matcha">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {savedMsg}
              </p>
            )}
            {error && (
              <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-vermilion py-2.5 text-sm font-bold text-white transition active:scale-[0.99] hover:bg-vermilion-dark disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>

          <Link
            to="/orders"
            className="flex items-center justify-between rounded-3xl border border-line bg-surface p-5 shadow-card transition hover:border-vermilion/40"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-vermilion/10 text-vermilion">
                <ReceiptText className="h-5 w-5" />
              </div>
              <div>
                <div className="font-semibold text-ink">Order History</div>
                <div className="text-xs text-muted">
                  {orders.length} {orders.length === 1 ? 'order' : 'orders'} placed
                </div>
              </div>
            </div>
            <span className="text-xs font-semibold text-vermilion">View all</span>
          </Link>
        </section>

        {/* Saved Addresses */}
        <section className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:rounded-3xl sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-ink">Saved Addresses</h2>
            <button
              type="button"
              onClick={() => {
                setEditingAddr(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-ink/90"
            >
              <Plus className="h-3.5 w-3.5" />
              Add New
            </button>
          </div>

          {addresses.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-line bg-paper p-8 text-center">
              <MapPin className="mx-auto h-7 w-7 text-muted" />
              <p className="mt-2 text-sm font-semibold text-ink">No saved addresses yet</p>
              <p className="mt-1 text-xs text-muted">
                Save your Home or Work address for one-tap checkout.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`rounded-2xl border p-4 ${
                    addr.isDefault ? 'border-vermilion/50 bg-vermilion/[0.03]' : 'border-line bg-paper'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-ink">{addr.label}</span>
                        {addr.isDefault && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-vermilion/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-vermilion">
                            <Star className="h-2.5 w-2.5 fill-current" />
                            Default
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-ink/85">{addr.address}</p>
                      {addr.landmark && (
                        <p className="mt-0.5 text-xs text-muted">Near: {addr.landmark}</p>
                      )}
                      {addr.deliveryPhone && (
                        <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-muted">
                          <Phone className="h-3 w-3" />
                          {addr.deliveryPhone}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAddr(addr);
                          setModalOpen(true);
                        }}
                        className="rounded-full p-2 text-muted hover:bg-white hover:text-ink"
                        aria-label="Edit address"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeAddress(addr.id)}
                        className="rounded-full p-2 text-muted hover:bg-red-50 hover:text-red-700"
                        aria-label="Delete address"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {!addr.isDefault && (
                    <button
                      type="button"
                      onClick={() => editAddress(addr.id, { isDefault: true })}
                      className="mt-2.5 text-xs font-semibold text-vermilion hover:underline"
                    >
                      Set as default
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Dedicated Sign Out footer card (safe distance from Save actions) */}
      <div className="mt-6 rounded-2xl border border-line bg-surface p-4 shadow-card sm:flex sm:items-center sm:justify-between sm:rounded-3xl sm:p-5">
        <div className="mb-3 sm:mb-0">
          <div className="text-sm font-bold text-ink">Sign out of this device</div>
          <p className="text-xs text-muted">
            Your saved addresses and order history remain safe in your account.
          </p>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-bold text-red-700 transition active:scale-[0.98] hover:bg-red-100 sm:w-auto"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>

      <AddressFormModal
        open={modalOpen}
        initial={editingAddr}
        defaultDeliveryPhone={user?.deliveryPhone || user?.phone || ''}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveAddress}
      />
    </main>
  );
}
