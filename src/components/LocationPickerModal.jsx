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
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] bg-paper shadow-sheet sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 border-b border-line px-5 pb-3.5 pt-3 sm:pt-5">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" />
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold tracking-tight text-ink">
              Delivery location
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-paper-deep text-ink transition hover:bg-line active:scale-90"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4">
          <div className="grid gap-2">
            <button
              type="button"
              onClick={onUseCurrentLocation}
              className="flex items-center gap-3 rounded-2xl bg-vermilion px-4 py-3.5 text-left text-white shadow-soft transition hover:bg-vermilion-dark active:scale-[0.99]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <LocateFixed className="h-4 w-4" />
              </span>
              <div>
                <div className="text-sm font-bold">Use my current location</div>
                <div className="text-[11px] text-white/80">
                  Pin your spot using GPS
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onAddNew}
              className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-left transition hover:border-ink/30 active:scale-[0.99]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-paper-deep text-ink">
                <Plus className="h-4 w-4" />
              </span>
              <div>
                <div className="text-sm font-bold text-ink">Add new address</div>
                <div className="text-[11px] text-muted">
                  Search or tap directly on the map
                </div>
              </div>
            </button>
          </div>

          <div className="mt-6">
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-muted">
              Saved locations
            </h3>

            {addresses.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed border-line bg-surface/60 p-6 text-center text-xs text-muted">
                No saved locations yet. Add one above for faster checkout.
              </div>
            ) : (
              <div className="mt-2 divide-y divide-line border-t border-line">
                {addresses.map((addr) => {
                  const isActive =
                    addr.id === activeAddressId || (!activeAddressId && addr.isDefault);
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => onSelectAddress(addr)}
                      className="flex w-full items-start gap-3 py-3.5 text-left transition hover:bg-paper-deep/50"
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
