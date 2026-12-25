import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ShieldCheck, User } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { useStore } from '../context/StoreContext';
import { googleSignIn } from '../lib/api';

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

export default function LoginPage() {
  const { isAuthenticated, user, completeSignIn, saveProfile, createAddress } = useStore();
  const googleBtnRef = useRef(null);

  const needsProfile =
    isAuthenticated && (!user?.name?.trim() || !user?.deliveryPhone?.trim());

  const [step, setStep] = useState(needsProfile ? 'profile' : 'google');
  const [name, setName] = useState(user?.name || '');
  const [deliveryPhone, setDeliveryPhone] = useState(user?.deliveryPhone || '');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (needsProfile) {
      setStep('profile');
      setName((prev) => prev || user?.name || '');
      setDeliveryPhone((prev) => prev || user?.deliveryPhone || user?.phone || '');
    }
  }, [needsProfile, user]);

  useEffect(() => {
    if (step !== 'google' || !GOOGLE_CLIENT_ID) return;

    let cancelled = false;

    const initGoogle = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return false;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          if (!response?.credential) return;
          setError('');
          setBusy(true);
          try {
            const data = await googleSignIn(response.credential);
            completeSignIn(data.token, data.customer);
            if (
              data.isNewUser ||
              !data.customer?.name?.trim() ||
              !data.customer?.deliveryPhone?.trim()
            ) {
              setName(data.customer?.name || '');
              setDeliveryPhone(data.customer?.deliveryPhone || '');
              setStep('profile');
            }
          } catch (err) {
            setError(err.message || 'Google Sign-In failed. Please try again.');
          } finally {
            setBusy(false);
          }
        },
      });
      const btnWidth = Math.min(
        300,
        Math.max(220, (googleBtnRef.current.parentElement?.clientWidth || 300) - 4)
      );
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: btnWidth,
      });
      return true;
    };

    if (!initGoogle()) {
      const interval = window.setInterval(() => {
        if (initGoogle()) window.clearInterval(interval);
      }, 250);
      return () => {
        cancelled = true;
        window.clearInterval(interval);
      };
    }

    return () => {
      cancelled = true;
    };
  }, [step, completeSignIn]);

  async function handleCompleteProfile(e) {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (deliveryPhone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit delivery phone number.');
      return;
    }

    setBusy(true);
    try {
      await saveProfile({
        name: name.trim(),
        deliveryPhone: deliveryPhone.trim(),
      });
      if (address.trim()) {
        await createAddress({
          label: 'Home',
          address: address.trim(),
          landmark: landmark.trim(),
          deliveryPhone: deliveryPhone.trim(),
          isDefault: true,
        });
      }
    } catch (err) {
      setError(err.message || 'Could not save your profile.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-paper px-4 py-6 sm:py-10">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-line bg-surface shadow-soft md:grid-cols-[1.05fr_1fr]">
        {/* Left Brand Panel */}
        <div className="relative hidden flex-col justify-between bg-ink p-10 text-white md:flex">
          <div>
            <div className="flex items-center gap-3">
              <BrandLogo className="h-12 w-12" rounded="rounded-xl" />
              <span className="font-display text-2xl font-bold tracking-tight">
                Oishii Cloud Box
              </span>
            </div>

            <h1 className="mt-10 font-display text-4xl font-bold leading-tight">
              Handcrafted bento, delivered warm to your door.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-white/75">
              Sign in with Google to save your addresses, track every order live, reorder
              favorites in one tap, and pay offline on delivery or pickup.
            </p>
          </div>

          <div className="space-y-2.5 text-xs text-white/80">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>Secure one-tap Google Sign-In</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-vermilion" />
              <span>Offline payment only — pay on delivery or pickup</span>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="flex flex-col justify-center p-6 sm:p-10">
          <div className="mb-6 flex flex-col items-center text-center md:hidden">
            <BrandLogo className="h-24 w-24" rounded="rounded-2xl" />
            <span className="mt-3 font-display text-2xl font-bold text-ink">
              Oishii Cloud Box
            </span>
            <span className="mt-0.5 text-xs font-medium text-muted">
              Bole Toh, Delicious!
            </span>
          </div>

          {step === 'google' && (
            <div className="text-center md:text-left">
              <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                Welcome!
              </h2>
              <p className="mt-2 text-sm text-muted">
                Sign in with your Google account to browse the menu, save addresses, and
                track orders live.
              </p>

              <div className="mt-6 flex flex-col items-center md:items-start">
                {GOOGLE_CLIENT_ID ? (
                  <div ref={googleBtnRef} className="min-h-[44px]" />
                ) : (
                  <div className="w-full rounded-2xl border border-amber-300/70 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
                    <strong>Setup needed:</strong> Add your free Google OAuth Client ID to{' '}
                    <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                      web/.env
                    </code>{' '}
                    as{' '}
                    <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                      VITE_GOOGLE_CLIENT_ID
                    </code>{' '}
                    and restart{' '}
                    <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                      npm run dev
                    </code>
                    .
                  </div>
                )}

                {busy && (
                  <p className="mt-3 text-xs font-medium text-muted">
                    Signing you in...
                  </p>
                )}
              </div>

              {error && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                  {error}
                </div>
              )}

              <p className="mt-6 text-xs text-muted">
                No passwords, no SMS delays. You&apos;ll add your delivery phone number
                next so riders can reach you.
              </p>
            </div>
          )}

          {step === 'profile' && (
            <form onSubmit={handleCompleteProfile}>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-matcha/10 text-matcha">
                <User className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-2xl font-bold text-ink">
                Almost ready!
              </h2>
              <p className="mt-1.5 text-sm text-muted">
                Add your delivery phone number (and optional first address) so the kitchen
                and rider can reach you.
              </p>

              <div className="mt-5 space-y-3.5">
                <div>
                  <label htmlFor="profile-name" className="block text-xs font-semibold text-muted">
                    Full Name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-delivery-phone"
                    className="block text-xs font-semibold text-muted"
                  >
                    Delivery Phone Number
                  </label>
                  <input
                    id="profile-delivery-phone"
                    type="tel"
                    required
                    autoFocus
                    value={deliveryPhone}
                    onChange={(e) => setDeliveryPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-address"
                    className="block text-xs font-semibold text-muted"
                  >
                    Home Address (optional)
                  </label>
                  <textarea
                    id="profile-address"
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House / flat no., street, area"
                    className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
                  />
                </div>

                {address.trim() && (
                  <div>
                    <label
                      htmlFor="profile-landmark"
                      className="block text-xs font-semibold text-muted"
                    >
                      Landmark (optional)
                    </label>
                    <input
                      id="profile-landmark"
                      type="text"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="Near park, school, or shop"
                      className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
                    />
                  </div>
                )}
              </div>

              {error && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="mt-6 w-full rounded-full bg-vermilion py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-vermilion-dark disabled:opacity-60"
              >
                {busy ? 'Saving...' : 'Start Ordering'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
