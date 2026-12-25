import { useMemo, useState } from 'react';
import { Clock, MapPin, RefreshCw, Search } from 'lucide-react';
import DishCard from '../components/DishCard';
import DishModal from '../components/DishModal';
import FloatingCartBar from '../components/FloatingCartBar';
import { useStore } from '../context/StoreContext';
import { formatTime12h } from '../lib/format';

const CATEGORIES = ['All', 'Bento', 'Ramen', 'Sushi', 'Sides', 'Drinks'];
const DIET_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'veg', label: 'Veg' },
  { key: 'egg', label: 'Egg' },
  { key: 'non-veg', label: 'Non-Veg' },
];

export default function MenuPage() {
  const {
    dishes,
    settings,
    isOpenNow,
    menuLoading,
    menuError,
    reloadMenu,
    addToCart,
    updateCartItemQty,
    getDishQtyInCart,
  } = useStore();

  const [category, setCategory] = useState('All');
  const [diet, setDiet] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedDish, setSelectedDish] = useState(null);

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

  const activeCity = settings?.serviceCities?.[0];
  const openLabel = settings?.operatingHours
    ? `${formatTime12h(settings.operatingHours.openTime)} – ${formatTime12h(
        settings.operatingHours.closeTime
      )}`
    : null;

  return (
    <main className="mx-auto max-w-6xl px-3.5 pb-40 pt-4 sm:px-6 sm:pb-28 sm:pt-8">
      {/* Compact Hero Banner */}
      <section className="overflow-hidden rounded-2xl border border-line bg-ink text-white shadow-soft sm:rounded-3xl">
        <div className="relative grid gap-5 p-5 sm:grid-cols-[1.35fr_1fr] sm:p-10">
          <div className="flex flex-col justify-center">
            <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-sm sm:px-3 sm:text-xs">
              <span
                className={`h-2 w-2 rounded-full ${
                  isOpenNow ? 'bg-emerald-400' : 'bg-red-400'
                }`}
              />
              {isOpenNow ? 'Accepting orders now' : 'Kitchen is currently closed'}
            </div>

            <h1 className="mt-3 font-display text-2xl font-bold leading-tight sm:mt-4 sm:text-4xl lg:text-5xl">
              Fresh Japanese bento, crafted to order.
            </h1>
            <p className="mt-2 max-w-lg text-xs leading-relaxed text-white/75 sm:mt-3 sm:text-base">
              Bole Toh, Delicious! Order online and pay offline on delivery or pickup.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-white/80 sm:mt-5 sm:text-sm">
              {openLabel && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-vermilion sm:h-4 sm:w-4" />
                  {openLabel}
                </span>
              )}
              {activeCity && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-vermilion sm:h-4 sm:w-4" />
                  {activeCity.name}
                  {activeCity.radiusKm ? ` · ${activeCity.radiusKm} km` : ''}
                </span>
              )}
            </div>
          </div>

          <div className="hidden overflow-hidden rounded-2xl sm:block">
            <img
              src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80"
              alt="Fresh bento bowl"
              className="h-full max-h-72 w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Closed Notice */}
      {settings && !isOpenNow && (
        <div className="mt-4 rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950 sm:text-sm">
          <strong>Kitchen is currently closed.</strong> You can browse our menu now and place
          your order when we open{openLabel ? ` (${openLabel})` : ''}.
        </div>
      )}

      {/* Search & Filters */}
      <section className="mt-5 space-y-3 sm:mt-8 sm:space-y-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bento, gyoza, ramen..."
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

        <div className="-mx-3.5 flex items-center gap-2 overflow-x-auto px-3.5 pb-1 no-scrollbar sm:mx-0 sm:px-0">
          {CATEGORIES.map((cat) => (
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
      </section>

      {/* Menu Grid: 1 compact horizontal stack on phones, 2-3 cols on tablet/desktop */}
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
            <p className="font-display text-lg font-semibold text-ink">No dishes found</p>
            <p className="mt-1 text-sm text-muted">
              Try clearing your search or switching category filters.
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
      <FloatingCartBar />
    </main>
  );
}
