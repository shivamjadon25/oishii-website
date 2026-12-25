import { useEffect, useRef, useState } from 'react';
import { Clock, Loader2, MapPin, User } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { useStore } from '../context/StoreContext';
import { googleSignIn } from '../lib/api';
import { formatTime12h } from '../lib/format';

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

export default function LoginPage() {
  const { isAuthenticated, user, settings, isOpenNow, completeSignIn, saveProfile } =
    useStore();
  const googleBtnRef = useRef(null);

  const needsProfile =
    isAuthenticated && (!user?.name?.trim() || !user?.deliveryPhone?.trim());

  const [step, setStep] = useState(needsProfile ? 'profile' : 'google');
  const [name, setName] = useState(user?.name || '');
  const [deliveryPhone, setDeliveryPhone] = useState(user?.deliveryPhone || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const openLabel = settings?.operatingHours
    ? `${formatTime12h(settings.operatingHours.openTime)} – ${formatTime12h(
        settings.operatingHours.closeTime
      )}`
    : null;
  const activeCity = settings?.serviceCities?.[0]?.name;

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
            setError(err.message || 'Sign-in failed. Please try again.');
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
      setError('Please enter your name.');
      return;
    }
    if (deliveryPhone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setBusy(true);
    try {
      await saveProfile({
        name: name.trim(),
        deliveryPhone: deliveryPhone.trim(),
      });
    } catch (err) {
      setError(err.message || 'Could not save your profile.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-[#fbf8f3] px-4 py-8">
      {/* Subtle warm radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 h-72 w-72 rounded-full bg-vermilion/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-0 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl"
      />

      <div className="relative w-full max-w-sm rounded-3xl border border-line/90 bg-surface/95 p-7 text-center shadow-soft backdrop-blur-sm sm:p-9">
        {step === 'google' ? (
          <>
            <div className="mx-auto flex h-36 w-36 items-center justify-center sm:h-40 sm:w-40">
              <BrandLogo className="h-full w-full shadow-none" rounded="rounded-2xl" />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium">
              {settings && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold ${
                    isOpenNow
                      ? 'bg-matcha/10 text-matcha'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isOpenNow ? 'bg-matcha' : 'bg-red-600'
                    }`}
                  />
                  {isOpenNow ? 'Open now' : 'Closed'}
                </span>
              )}
              {openLabel && (
                <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2.5 py-1 text-muted">
                  <Clock className="h-3 w-3 text-vermilion" />
                  {openLabel}
                </span>
              )}
              {activeCity && (
                <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2.5 py-1 text-muted">
                  <MapPin className="h-3 w-3 text-vermilion" />
                  {activeCity}
                </span>
              )}
            </div>

            <div className="mt-6 flex flex-col items-center">
              {GOOGLE_CLIENT_ID ? (
                <div ref={googleBtnRef} className="min-h-[44px]" />
              ) : (
                <div className="w-full rounded-2xl border border-amber-300/70 bg-amber-50 p-3 text-xs text-amber-950">
                  Google Sign-In is not configured.
                </div>
              )}

              {busy && (
                <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-vermilion" />
                  Signing in...
                </p>
              )}
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-left text-xs font-medium text-red-800">
                {error}
              </div>
            )}

            <p className="mt-6 text-[11px] text-muted">
              Pay offline on delivery or pickup.
            </p>
          </>
        ) : (
          <form onSubmit={handleCompleteProfile} className="text-left">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-vermilion/10 text-vermilion">
              <User className="h-5 w-5" />
            </div>
            <h1 className="mt-4 text-center font-display text-2xl font-bold text-ink">
              One last step
            </h1>
            <p className="mt-1 text-center text-xs text-muted">
              Add your name &amp; mobile number for order updates.
            </p>

            <div className="mt-6 space-y-4">
              <div>
                <label htmlFor="profile-name" className="block text-xs font-semibold text-muted">
                  Your Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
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
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-vermilion py-3.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.99] hover:bg-vermilion-dark disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {busy ? 'Saving...' : 'Continue'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
