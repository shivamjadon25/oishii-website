import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Loader2,
  LogOut,
  MapPin,
  Moon,
  Pencil,
  Phone,
  Plus,
  ReceiptText,
  ShieldCheck,
  Star,
  Sun,
  Trash2,
} from 'lucide-react';
import AddressFormModal from '../components/AddressFormModal';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';

export default function AccountPage() {
  const { user, saveProfile, createAddress, editAddress, removeAddress, signOut, orders } =
    useStore();
  const { isDark, setTheme } = useTheme();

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
      setSavedMsg('Profile updated.');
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
    <main className="mx-auto max-w-4xl px-4 pb-28 pt-5 sm:px-6 sm:pb-20 sm:pt-9">
      <div className="animate-fade-up flex flex-wrap items-center gap-4 border-b border-line pb-6">
        {user?.avatar && (
          <img
            src={user.avatar}
            alt={user.name || 'Profile'}
            className="h-14 w-14 rounded-2xl border border-line object-cover shadow-sm"
          />
        )}
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">
            My account<span className="text-vermilion">.</span>
          </h1>
          <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm text-muted">
            <ShieldCheck className="h-4 w-4 text-matcha" />
            <span>
              Signed in as{' '}
              <strong className="text-ink">{user?.email || user?.phone}</strong>
            </span>
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        {/* Profile Settings */}
        <section className="animate-fade-up space-y-6">
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <h2 className="font-display text-lg font-bold text-ink">Profile details</h2>

            <div>
              <label htmlFor="acc-name" className="block text-xs font-semibold text-muted">
                Full name
              </label>
              <input
                id="acc-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-base text-ink transition focus:border-ink focus:outline-none sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="acc-delivery-phone"
                className="block text-xs font-semibold text-muted"
              >
                Default delivery phone number
              </label>
              <input
                id="acc-delivery-phone"
                type="tel"
                value={deliveryPhone}
                onChange={(e) => setDeliveryPhone(e.target.value)}
                placeholder="Phone number riders should call"
                className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-base text-ink transition focus:border-ink focus:outline-none sm:text-sm"
              />
              <p className="mt-1 text-[11px] text-muted">
                Separate from your login number. Riders will call this when delivering.
              </p>
            </div>

            {savedMsg && (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-matcha">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {savedMsg}
              </p>
            )}
            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-vermilion py-3 text-sm font-bold text-white shadow-soft transition hover:bg-vermilion-dark active:scale-[0.98] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </form>

          <Link
            to="/orders"
            className="flex items-center justify-between rounded-2xl bg-surface p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-soft"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-vermilion/10 text-vermilion">
                <ReceiptText className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display font-bold text-ink">Order history</div>
                <div className="tabular-nums text-xs text-muted">
                  {orders.length} {orders.length === 1 ? 'order' : 'orders'} placed
                </div>
              </div>
            </div>
            <span className="text-xs font-bold text-vermilion">View all</span>
          </Link>
        </section>

        {/* Saved Addresses */}
        <section className="animate-fade-up" style={{ animationDelay: '70ms' }}>
          <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
            <h2 className="font-display text-lg font-bold text-ink">Saved addresses</h2>
            <button
              type="button"
              onClick={() => {
                setEditingAddr(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-paper transition hover:bg-vermilion hover:text-white active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              Add new
            </button>
          </div>

          {addresses.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-line bg-surface/60 p-8 text-center">
              <MapPin className="mx-auto h-7 w-7 text-muted" />
              <p className="mt-2 font-display text-base font-bold text-ink">
                No saved addresses yet
              </p>
              <p className="mt-1 text-xs text-muted">
                Save your Home or Work address for one-tap checkout.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-line">
              {addresses.map((addr) => (
                <div key={addr.id} className="py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-base font-bold text-ink">
                          {addr.label}
                        </span>
                        {addr.isDefault && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-vermilion/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-vermilion">
                            <Star className="h-2.5 w-2.5 fill-current" />
                            Default
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-ink/80">{addr.address}</p>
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
                        className="rounded-full p-2 text-muted transition hover:bg-paper-deep hover:text-ink"
                        aria-label="Edit address"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeAddress(addr.id)}
                        className="rounded-full p-2 text-muted transition hover:bg-red-50 hover:text-red-700"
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
                      className="mt-2 text-xs font-bold text-vermilion hover:underline"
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

      {/* Appearance switcher */}
      <div className="mt-10 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-sm font-bold text-ink">Appearance</div>
          <p className="text-xs text-muted">
            Choose between warm light mode and espresso dark mode.
          </p>
        </div>
        <div className="relative inline-grid grid-cols-2 rounded-full bg-paper-deep p-1">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 left-0 top-1 w-[calc(50%-4px)] rounded-full bg-surface shadow-pill transition-transform duration-300 ease-spring"
            style={{
              transform: isDark ? 'translateX(calc(100% + 4px))' : 'translateX(4px)',
            }}
          />
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              !isDark ? 'text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            <Sun
              className={`h-3.5 w-3.5 transition-transform duration-500 ease-bounce ${
                !isDark ? 'rotate-0 text-amber-500' : 'rotate-90'
              }`}
            />
            Light
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              isDark ? 'text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            <Moon
              className={`h-3.5 w-3.5 transition-transform duration-500 ease-bounce ${
                isDark ? 'rotate-0 text-amber-400' : '-rotate-45'
              }`}
            />
            Dark
          </button>
        </div>
      </div>

      {/* Dedicated Sign Out row */}
      <div className="mt-10 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-sm font-bold text-ink">Sign out of this device</div>
          <p className="text-xs text-muted">
            Your saved addresses and order history remain safe in your account.
          </p>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-100 active:scale-[0.98] sm:w-auto"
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
