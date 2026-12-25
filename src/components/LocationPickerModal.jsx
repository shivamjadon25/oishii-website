import { CheckCircle2, LocateFixed, MapPin, Plus, X } from 'lucide-react';

export default function LocationPickerModal({
  open,
  addresses = [],
  activeAddressId,
  onClose,
  onSelectAddress,
  onAddNew,
  onUseCurrentLocation,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-surface shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 border-b border-line px-5 pb-3 pt-3 sm:pt-5">
          <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-line sm:hidden" />
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink">
              Select Delivery Location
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
        </div>

        <div className="overflow-y-auto px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4">
          {/* Quick Actions */}
          <div className="grid gap-2">
            <button
              type="button"
              onClick={onUseCurrentLocation}
              className="flex items-center gap-3 rounded-2xl border border-vermilion/30 bg-vermilion/[0.04] px-4 py-3 text-left transition hover:bg-vermilion/[0.08]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-vermilion/15 text-vermilion">
                <LocateFixed className="h-4 w-4" />
              </span>
              <div>
                <div className="text-sm font-bold text-vermilion">
                  Use my current location
                </div>
                <div className="text-[11px] text-muted">
                  Fetch exact spot using GPS &amp; pin on map
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onAddNew}
              className="flex items-center gap-3 rounded-2xl border border-line bg-paper px-4 py-3 text-left transition hover:border-ink/30"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink/5 text-ink">
                <Plus className="h-4 w-4" />
              </span>
              <div>
                <div className="text-sm font-bold text-ink">Add new location</div>
                <div className="text-[11px] text-muted">
                  Pick on map &amp; save with a custom name
                </div>
              </div>
            </button>
          </div>

          {/* Saved Locations */}
          <div className="mt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Saved Locations
            </h3>

            {addresses.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed border-line bg-paper p-6 text-center text-xs text-muted">
                No saved locations yet. Add one above for faster checkout.
              </div>
            ) : (
              <div className="mt-2.5 space-y-2">
                {addresses.map((addr) => {
                  const isActive = addr.id === activeAddressId || (!activeAddressId && addr.isDefault);
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => onSelectAddress(addr)}
                      className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                        isActive
                          ? 'border-vermilion bg-vermilion/[0.04]'
                          : 'border-line bg-paper hover:border-ink/25'
                      }`}
                    >
                      <MapPin
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          isActive ? 'text-vermilion' : 'text-muted'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-ink">{addr.label}</span>
                          {isActive && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-vermilion" />
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted">
                          {addr.address}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
