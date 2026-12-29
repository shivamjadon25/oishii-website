import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Clock, MapPin, RefreshCw, Search, X } from 'lucide-react';
import AddressFormModal from '../components/AddressFormModal';
import BucketLoader from '../components/BucketLoader';
import DishCard from '../components/DishCard';
import DishModal from '../components/DishModal';
import FloatingCartBar from '../components/FloatingCartBar';
import LocationPickerModal from '../components/LocationPickerModal';
import { useStore } from '../context/StoreContext';
import { formatTime12h } from '../lib/format';

export default function MenuPage() {
  const {
    user,
    dishes,
    settings,
    isOpenNow,
    menuLoading,
    menuError,
    reloadMenu,
    addToCart,
    updateCartItemQty,
    getDishQtyInCart,
    createAddress,
    editAddress,
  } = useStore();

  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedDish, setSelectedDish] = useState(null);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [autoLocate, setAutoLocate] = useState(false);

  const tabContainerRef = useRef(null);
  const tabRefs = useRef({});
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0, ready: false });

  const addresses = user?.addresses || [];
  const activeAddress = addresses.find((a) => a.isDefault) || addresses[0] || null;
  const activeCity = settings?.serviceCities?.[0];
  const cityLat = activeCity?.lat;
  const cityLng = activeCity?.lng;
  const defaultMapCoords = useMemo(
    () =>
      Number.isFinite(cityLat) && Number.isFinite(cityLng)
        ? { lat: cityLat, lng: cityLng }
        : null,
    [cityLat, cityLng]
  );

  const categories = useMemo(() => {
    const present = [...new Set(dishes.map((d) => d.category).filter(Boolean))];
    return ['All', ...present];
  }, [dishes]);

  const updatePill = (activeCat) => {
    const el = tabRefs.current[activeCat];
    if (!el) return;
    setPillStyle({
      left: el.offsetLeft,
      width: el.offsetWidth,
      ready: true,
    });
  };

  useEffect(() => {
    updatePill(category);
    const onResize = () => updatePill(category);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [category, categories.length]);

  const filteredDishes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dishes.filter((d) => {
      if (category !== 'All' && d.category !== category) return false;
      if (
        q &&
        !d.name.toLowerCase().includes(q) &&
        !(d.description || '').toLowerCase().includes(q) &&
        !(d.category || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [dishes, category, search]);

  const openLabel = settings?.operatingHours
    ? `${formatTime12h(settings.operatingHours.openTime)} – ${formatTime12h(
        settings.operatingHours.closeTime
      )}`
    : null;

  async function handleSelectAddress(addr) {
    setPickerOpen(false);
    if (!addr.isDefault) {
      await editAddress(addr.id, { isDefault: true }).catch(() => {});
    }
  }

  async function handleSaveNewAddress(payload) {
    await createAddress({ ...payload, isDefault: true });
  }

  return (
    <main className="mx-auto max-w-6xl px-4 pb-40 pt-5 sm:px-6 sm:pb-28 sm:pt-9">
      {/* Compact delivery bar directly on the warm canvas */}
      <div className="animate-fade-up flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="group inline-flex min-w-0 max-w-full items-center gap-2 rounded-full bg-paper-deep/90 py-1.5 pl-2.5 pr-3.5 text-left transition hover:bg-paper-deep active:scale-[0.98]"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-vermilion text-white">
            <MapPin className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0 truncate text-xs font-semibold text-ink sm:text-[13px]">
            {activeAddress ? (
              <>
                <span className="font-medium text-muted">Deliver to </span>
                {activeAddress.label}
                <span className="hidden font-normal text-muted sm:inline">
                  {' '}
                  · {activeAddress.address}
                </span>
              </>
            ) : (
              'Set delivery location'
            )}
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-200 group-hover:translate-y-0.5" />
        </button>

        {openLabel && (
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
            <Clock className="h-3.5 w-3.5 text-vermilion" />
            <span className="tabular-nums">{openLabel}</span>
            <span className="text-line">·</span>
            <span className="inline-flex items-center gap-1 font-semibold text-matcha">
              <span className="h-1.5 w-1.5 rounded-full bg-matcha" />
              Pure Veg
            </span>
          </div>
        )}
      </div>

      {/* Editorial Hero */}
      <section className="animate-fade-up mt-6 grid items-end gap-6 border-b border-line pb-6 sm:mt-8 sm:grid-cols-[1fr_auto] sm:pb-8">
        <div>
          <div className="mb-3 flex items-center gap-2.5">
            <span className="hanko-stamp font-jp inline-block rounded px-1.5 py-0.5 text-[11px] font-bold">
              おいしい
            </span>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
              {activeCity?.name || 'Agra'} Cloud Kitchen
            </span>
          </div>

          <h1 className="font-display text-3xl font-extrabold leading-[1.06] tracking-tight text-ink sm:text-5xl">
            Hot boxes, tossed fresh
            <span className="text-vermilion">.</span>
          </h1>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            Bole Toh, Delicious! Freshly prepared meals delivered straight from our kitchen to your door.
          </p>
        </div>

        <div className="hidden items-center gap-3 pb-1 sm:flex">
          <BucketLoader size={82} label="Oishii Cloud Box" />
        </div>
      </section>

      {/* Closed Notice */}
      {settings && !isOpenNow && (
        <div className="animate-fade-in mt-5 flex items-center gap-2.5 rounded-2xl border border-amber-300/70 bg-amber-50/90 px-4 py-3 text-xs leading-relaxed text-amber-950 sm:text-sm">
          <Clock className="h-4 w-4 shrink-0 text-amberwarm" />
          <span>
            <strong>Kitchen is closed right now.</strong> Browse freely and place your order when we open{openLabel ? ` (${openLabel})` : ''}.
          </span>
        </div>
      )}

      {/* Sticky Category Tabs with gliding active pill + Search */}
      <section className="sticky top-14 z-20 -mx-4 mt-4 border-b border-line/80 bg-paper/95 px-4 pb-3 pt-3 backdrop-blur-md sm:top-[68px] sm:-mx-6 sm:mt-6 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {categories.length > 1 ? (
            <div
              ref={tabContainerRef}
              className="no-scrollbar w-full min-w-0 overflow-x-auto sm:w-auto sm:flex-1"
            >
              <div className="relative inline-flex min-w-max items-center gap-1 py-0.5">
                {pillStyle.ready && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0.5 left-0 top-0.5 rounded-full bg-ink transition-all duration-300 ease-spring"
                    style={{
                      transform: `translateX(${pillStyle.left}px)`,
                      width: `${pillStyle.width}px`,
                    }}
                  />
                )}
                {categories.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      ref={(el) => {
                        tabRefs.current[cat] = el;
                      }}
                      type="button"
                      onClick={(e) => {
                        setCategory(cat);
                        e.currentTarget.scrollIntoView({
                          behavior: 'smooth',
                          inline: 'center',
                          block: 'nearest',
                        });
                      }}
                      className={`relative z-10 shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition-colors duration-200 sm:text-sm ${
                        active
                          ? pillStyle.ready
                            ? 'text-paper'
                            : 'bg-ink text-paper'
                          : 'text-muted hover:text-ink'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="font-display text-sm font-bold text-ink">Full Menu</div>
          )}

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes..."
              className="w-full rounded-full border border-line bg-surface py-2 pl-9 pr-8 text-base text-ink placeholder:text-muted/65 transition focus:border-ink focus:outline-none sm:text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Menu Grid */}
      <section className="mt-5 sm:mt-8">
        {menuLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-9 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="flex flex-row-reverse gap-3.5 sm:flex-col sm:gap-3">
                <div className="skeleton-shimmer h-28 w-28 shrink-0 rounded-2xl sm:aspect-[4/3] sm:h-auto sm:w-full" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="skeleton-shimmer h-3 w-20 rounded-full" />
                  <div className="skeleton-shimmer h-5 w-3/4 rounded-full" />
                  <div className="skeleton-shimmer h-3 w-full rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : menuError ? (
          <div className="rounded-2xl border border-red-200 bg-red-50/80 p-8 text-center">
            <p className="text-sm font-medium text-red-800">{menuError}</p>
            <button
              type="button"
              onClick={reloadMenu}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-vermilion px-5 py-2.5 text-xs font-bold text-white transition hover:bg-vermilion-dark active:scale-95"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try again
            </button>
          </div>
        ) : filteredDishes.length === 0 ? (
          <div className="py-16 text-center">
            <BucketLoader size={64} label="No dishes found" />
            <p className="mt-4 font-display text-xl font-bold text-ink">
              {dishes.length === 0 ? 'Menu coming soon' : 'No matching dishes'}
            </p>
            <p className="mt-1 text-sm text-muted">
              {dishes.length === 0
                ? 'Fresh items will appear here as soon as the kitchen adds them.'
                : 'Try clearing your search or picking another category.'}
            </p>
            {(search || category !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategory('All');
                }}
                className="mt-5 rounded-full bg-ink px-5 py-2 text-xs font-semibold text-paper transition hover:bg-vermilion hover:text-white"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <div
            key={category}
            className="grid gap-4 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3"
          >
            {filteredDishes.map((dish, idx) => (
              <DishCard
                key={dish.id}
                dish={dish}
                index={idx}
                qtyInCart={getDishQtyInCart(dish.id)}
                onQuickAdd={(d) => addToCart(d, 1, '')}
                onUpdateQty={(dishId, delta) => updateCartItemQty(dishId, '', delta)}
                onOpen={setSelectedDish}
              />
            ))}
          </div>
        )}
      </section>

      <DishModal
        dish={selectedDish}
        onClose={() => setSelectedDish(null)}
        onAdd={addToCart}
      />
      <LocationPickerModal
        open={pickerOpen}
        addresses={addresses}
        activeAddressId={activeAddress?.id}
        onClose={() => setPickerOpen(false)}
        onSelectAddress={handleSelectAddress}
        onAddNew={() => {
          setPickerOpen(false);
          setAutoLocate(false);
          setAddrModalOpen(true);
        }}
        onUseCurrentLocation={() => {
          setPickerOpen(false);
          setAutoLocate(true);
          setAddrModalOpen(true);
        }}
      />
      <AddressFormModal
        open={addrModalOpen}
        initial={null}
        autoLocate={autoLocate}
        defaultCoords={defaultMapCoords}
        defaultDeliveryPhone={user?.deliveryPhone || user?.phone || ''}
        onClose={() => setAddrModalOpen(false)}
        onSave={handleSaveNewAddress}
      />
      <FloatingCartBar />
    </main>
  );
}
