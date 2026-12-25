import { useMemo, useState } from 'react';
import { ChevronDown, Clock, MapPin, RefreshCw, Search } from 'lucide-react';
import AddressFormModal from '../components/AddressFormModal';
import DishCard from '../components/DishCard';
import DishModal from '../components/DishModal';
import FloatingCartBar from '../components/FloatingCartBar';
import LocationPickerModal from '../components/LocationPickerModal';
import { useStore } from '../context/StoreContext';
import { formatTime12h } from '../lib/format';

const DIET_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'veg', label: 'Veg' },
  { key: 'egg', label: 'Egg' },
  { key: 'non-veg', label: 'Non-Veg' },
];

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
  const [diet, setDiet] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedDish, setSelectedDish] = useState(null);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [autoLocate, setAutoLocate] = useState(false);

  const addresses = user?.addresses || [];
  const activeAddress = addresses.find((a) => a.isDefault) || addresses[0] || null;
  const activeCity = settings?.serviceCities?.[0];
  const defaultMapCoords =
    activeCity && Number.isFinite(activeCity.lat) && Number.isFinite(activeCity.lng)
      ? { lat: activeCity.lat, lng: activeCity.lng }
      : null;

  const categories = useMemo(() => {
    const present = [...new Set(dishes.map((d) => d.category).filter(Boolean))];
    return ['All', ...present];
  }, [dishes]);

  const filteredDishes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dishes.filter((d) => {
      if (category !== 'All' && d.category !== category) return false;
      if (diet !== 'all' && d.dietType !== diet) return false;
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
  }, [dishes, category, diet, search]);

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
    <main className="mx-auto max-w-6xl px-3.5 pb-40 pt-4 sm:px-6 sm:pb-28 sm:pt-7">
      {/* Minimal Location & Hours Bar */}
      <section className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:rounded-3xl sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Clickable Delivery Location */}
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="flex min-w-0 items-start gap-2.5 rounded-2xl bg-paper px-3.5 py-2.5 text-left transition active:scale-[0.99] hover:bg-line/50 sm:max-w-md"
          >
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-vermilion" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1 text-xs font-bold text-ink">
                <span className="truncate">
                  {activeAddress ? activeAddress.label : 'Select delivery location'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted" />
              </div>
              <p className="truncate text-[11px] text-muted sm:text-xs">
                {activeAddress
                  ? activeAddress.address
                  : 'Tap to use GPS or pin on map'}
              </p>
            </div>
          </button>

          {/* Status & Opening Hours */}
          <div className="flex flex-wrap items-center gap-2 text-xs sm:justify-end">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold ${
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
              {isOpenNow ? 'Open now' : 'Closed now'}
            </span>

            {openLabel && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1.5 font-medium text-ink">
                <Clock className="h-3.5 w-3.5 text-vermilion" />
                {openLabel}
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 border-t border-line/70 pt-3.5">
          <h1 className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
            Oishii Cloud Box
          </h1>
          <p className="mt-0.5 text-xs text-muted sm:text-sm">
            Bole Toh, Delicious! Order online &amp; pay offline on delivery or pickup.
          </p>
        </div>
      </section>

      {/* Closed Notice */}
      {settings && !isOpenNow && (
        <div className="mt-4 rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950 sm:text-sm">
          <strong>Kitchen is currently closed.</strong> You can browse the menu now and
          order when we open{openLabel ? ` (${openLabel})` : ''}.
        </div>
      )}

      {/* Search & Filters */}
      <section className="mt-5 space-y-3 sm:mt-6 sm:space-y-3.5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search menu..."
              className="w-full rounded-full border border-line bg-surface py-2.5 pl-10 pr-4 text-base text-ink placeholder:text-muted/70 shadow-sm focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {DIET_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setDiet(f.key)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  diet === f.key
                    ? 'border-ink bg-ink text-white'
                    : 'border-line bg-surface text-muted hover:border-ink/30 hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {categories.length > 1 && (
          <div className="-mx-3.5 flex items-center gap-2 overflow-x-auto px-3.5 pb-1 no-scrollbar sm:mx-0 sm:px-0">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                  category === cat
                    ? 'bg-vermilion text-white shadow-sm'
                    : 'border border-line bg-surface text-ink/80 hover:bg-line/50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Menu Grid */}
      <section className="mt-4 sm:mt-6">
        {menuLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-32 animate-pulse rounded-2xl border border-line bg-surface/70 sm:h-80"
              />
            ))}
          </div>
        ) : menuError ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm font-medium text-red-800">{menuError}</p>
            <button
              type="button"
              onClick={reloadMenu}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : filteredDishes.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface p-8 text-center sm:p-10">
            <p className="font-display text-lg font-semibold text-ink">
              {dishes.length === 0 ? 'Menu coming soon' : 'No matching items'}
            </p>
            <p className="mt-1 text-sm text-muted">
              {dishes.length === 0
                ? 'Fresh items will appear here as soon as the kitchen adds them.'
                : 'Try clearing your search or switching filters.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {filteredDishes.map((dish) => (
              <DishCard
                key={dish.id}
                dish={dish}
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
