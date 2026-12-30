import { useEffect, useRef, useState } from 'react';
import { Clock, Loader2, MapPin, User } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import BucketLoader from '../components/BucketLoader';
import PoweredBy from '../components/PoweredBy';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import { googleSignIn } from '../lib/api';
import { formatTime12h } from '../lib/format';

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

export default function LoginPage() {
  const { isAuthenticated, user, settings, isOpenNow, completeSignIn, saveProfile } =
    useStore();
  const { isDark } = useTheme();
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
        theme: isDark ? 'filled_black' : 'outline',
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
  }, [step, completeSignIn, isDark]);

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
    <div className="flex min-h-[100dvh] flex-col bg-paper lg:grid lg:grid-cols-[1.08fr_1fr]">
      {/* Desktop Warm Lacquer Brand Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-vermilion p-12 text-white lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 -top-28 h-96 w-96 rounded-full bg-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-ink/15"
        />

        <div className="relative flex items-center gap-3">
          <span className="font-jp rounded border border-white/50 px-2 py-0.5 text-xs font-bold tracking-wider">
            おいしい
          </span>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/80">
            {activeCity || 'Agra'} Cloud Kitchen
          </span>
        </div>

        <div className="relative my-auto py-10">
          <BucketLoader size={120} label="Oishii Cloud Box" />
          <h1 className="mt-8 font-display text-5xl font-extrabold leading-[1.04] tracking-tight">
            Bole Toh,
            <br />
            Delicious!
          </h1>
          <p className="mt-4 max-w-sm text-base leading-relaxed text-white/85">
            100% pure veg boxes cooked fresh to order, delivered hot with live kitchen tracking.
          </p>
        </div>

        <div className="relative flex flex-wrap items-center gap-4 text-xs font-semibold text-white/90">
          {settings && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  isOpenNow ? 'bg-emerald-300' : 'bg-amber-200'
                }`}
              />
              {isOpenNow ? 'Open right now' : 'Currently closed'}
            </span>
          )}
          {openLabel && (
            <span className="tabular-nums inline-flex items-center gap-1.5 text-white/80">
              <Clock className="h-3.5 w-3.5" />
              {openLabel}
            </span>
          )}
          {activeCity && (
            <span className="inline-flex items-center gap-1.5 text-white/80">
              <MapPin className="h-3.5 w-3.5" />
              {activeCity}
            </span>
          )}
        </div>
      </aside>

      {/* Mobile Compact Vermilion Brand Banner */}
      <div className="pt-safe relative overflow-hidden rounded-b-[2rem] bg-vermilion px-6 pb-8 pt-6 text-white shadow-soft lg:hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-ink/15"
        />

        <div className="relative flex items-center gap-2.5">
          <span className="font-jp rounded border border-white/50 px-2 py-0.5 text-[11px] font-bold tracking-wider">
            おいしい
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/85">
            {activeCity || 'Agra'} Cloud Kitchen
          </span>
        </div>

        <div className="relative mt-6 flex items-center gap-4">
          <BucketLoader size={76} label="Oishii Cloud Box" />
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-extrabold leading-[1.06] tracking-tight">
              Bole Toh,
              <br />
              Delicious!
            </h1>
          </div>
        </div>
        <p className="relative mt-3 max-w-xs text-xs leading-relaxed text-white/85">
          100% pure veg boxes cooked fresh to order, delivered hot with live kitchen tracking.
        </p>
      </div>

      {/* Sign-In Panel */}
      <main className="pb-safe flex flex-1 flex-col items-center justify-between px-5 pb-6 pt-6 sm:px-8 lg:min-h-[100dvh] lg:justify-center lg:py-10">
        <div className="animate-fade-up w-full max-w-sm lg:my-auto">
          {step === 'google' ? (
            <div className="rounded-3xl border border-line bg-surface p-6 shadow-card lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
              <div className="text-left">
                <span className="font-display text-2xl font-extrabold tracking-tight text-ink lg:text-3xl">
                  Oishii Cloud Box<span className="text-vermilion">.</span>
                </span>
                <p className="mt-1 text-sm text-muted">
                  Sign in with Google to order in seconds.
                </p>
              </div>

              {(settings || openLabel) && (
                <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] font-medium lg:hidden">
                  {settings && (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-semibold ${
                        isOpenNow
                          ? 'border-matcha/25 bg-matcha/10 text-matcha'
                          : 'border-vermilion/25 bg-vermilion/10 text-vermilion'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isOpenNow ? 'bg-matcha' : 'bg-vermilion'
                        }`}
                      />
                      {isOpenNow ? 'Open now' : 'Closed'}
                    </span>
                  )}
                  {openLabel && (
                    <span className="tabular-nums inline-flex items-center gap-1 rounded-full border border-line bg-paper-deep px-2.5 py-1 text-muted">
                      <Clock className="h-3 w-3 text-vermilion" />
                      {openLabel}
                    </span>
                  )}
                </div>
              )}

              <div className="mt-5 border-t border-line/70 pt-5 lg:mt-8 lg:border-0 lg:pt-0">
                <div className="flex flex-col items-center lg:items-start">
                  {GOOGLE_CLIENT_ID ? (
                    <div
                      ref={googleBtnRef}
                      className="inline-flex h-[40px] items-center justify-center overflow-hidden rounded-full"
                      style={{ colorScheme: 'light' }}
                    />
                  ) : (
                    <div className="w-full rounded-2xl border border-amber-300/70 bg-amber-50 p-3.5 text-xs text-amber-950">
                      Google Sign-In is not configured.
                    </div>
                  )}

                  {busy && (
                    <div className="mt-4 flex justify-center">
                      <BucketLoader size={44} label="Signing in" />
                    </div>
                  )}
                </div>

                <p className="mt-4 text-center text-[11px] font-medium text-muted lg:hidden">
                  Freshly cooked • Live order tracking
                </p>
              </div>

              {error && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-left text-xs font-medium text-red-800">
                  {error}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleCompleteProfile} className="text-left">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-vermilion/10 text-vermilion">
                <User className="h-5 w-5" />
              </div>
              <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink">
                One last step
              </h1>
              <p className="mt-1 text-sm text-muted">
                Add your name and mobile number for delivery updates.
              </p>

              <div className="mt-7 space-y-4">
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
                    className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-base text-ink transition focus:border-ink focus:outline-none sm:text-sm"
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
                    className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-base text-ink transition focus:border-ink focus:outline-none sm:text-sm"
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
                className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full bg-vermilion py-3.5 text-sm font-bold text-white shadow-soft transition hover:bg-vermilion-dark active:scale-[0.98] disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {busy ? 'Saving...' : 'Start Ordering'}
              </button>
            </form>
          )}
          <PoweredBy className="mt-8 hidden text-left lg:block" />
        </div>
        <PoweredBy className="mt-6 text-center lg:hidden" />
      </main>
    </div>
  );
}
