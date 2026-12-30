import { useCallback, useEffect, useRef, useState } from 'react';
import { LocateFixed, Loader2, MapPin, Search, X } from 'lucide-react';
import BucketLoader from './BucketLoader';

const PRESET_LABELS = ['Home', 'Work', 'Other'];
const DEFAULT_CENTER = { lat: 27.1767, lng: 78.0081 }; // Agra fallback

async function reverseGeocode(lat, lng) {
  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1`,
      { headers: { Accept: 'application/json' } }
    );
    if (!resp.ok) return '';
    const data = await resp.json();
    return data?.display_name || '';
  } catch {
    return '';
  }
}

async function queryNominatim(q, viewbox, signal) {
  const resp = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&viewbox=${encodeURIComponent(
      viewbox
    )}&q=${encodeURIComponent(q)}&limit=6&addressdetails=1`,
    {
      headers: { Accept: 'application/json' },
      signal,
    }
  );
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status}`);
  }
  const data = await resp.json();
  return Array.isArray(data) ? data : [];
}

async function searchPlaces(query, biasCoords, signal) {
  const clean = query.trim();
  if (!clean) return { results: [], error: '' };

  const lat = Number(biasCoords?.lat) || DEFAULT_CENTER.lat;
  const lng = Number(biasCoords?.lng) || DEFAULT_CENTER.lng;

  // Viewbox around the kitchen city (~30km radius) to prioritize nearby results first
  const delta = 0.3;
  const viewbox = `${(lng - delta).toFixed(4)},${(lat + delta).toFixed(4)},${(
    lng + delta
  ).toFixed(4)},${(lat - delta).toFixed(4)}`;

  const hasCityHint = /\b(agra|delhi|noida|gurgaon|gurugram|jaipur|lucknow|mathura|firozabad|kanpur|india)\b/i.test(
    clean
  );

  try {
    // 1) Search scoped to Agra first when user didn't type a city name
    let rawItems = [];
    if (!hasCityHint) {
      rawItems = await queryNominatim(`${clean}, Agra`, viewbox, signal);
    }

    // 2) Auto-retry / supplement with the exact raw query if Agra-scoped returned few results
    if (rawItems.length < 3) {
      const broadItems = await queryNominatim(clean, viewbox, signal);
      rawItems = [...rawItems, ...broadItems];
    }

    const seen = new Set();
    const mapped = [];
    for (const item of rawItems) {
      const display = String(item.display_name || '').trim();
      const key = display.toLowerCase();
      if (!display || seen.has(key)) continue;
      seen.add(key);
      mapped.push({
        place_id: String(item.place_id),
        lat: Number(item.lat),
        lon: Number(item.lon),
        title: item.name || display.split(',')[0] || clean,
        display_name: display,
      });
      if (mapped.length >= 6) break;
    }
    return { results: mapped, error: '' };
  } catch (err) {
    if (err?.name === 'AbortError') return { aborted: true, results: [], error: '' };
    return {
      results: [],
      error: 'Could not reach location search. Check internet or tap on the map.',
    };
  }
}

export default function AddressFormModal({
  open,
  initial,
  defaultDeliveryPhone = '',
  defaultCoords = null,
  autoLocate = false,
  onClose,
  onSave,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const wasOpenRef = useRef(false);
  const lastInitialIdRef = useRef(null);
  const geocodeReqIdRef = useRef(0);
  const searchReqIdRef = useRef(0);
  const searchAbortRef = useRef(null);
  const manualAddressEditRef = useRef(false);

  const [label, setLabel] = useState('Home');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [deliveryPhone, setDeliveryPhone] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [coords, setCoords] = useState(DEFAULT_CENTER);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchEmpty, setSearchEmpty] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [locationError, setLocationError] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const movePin = useCallback(async (lat, lng, shouldGeocode = true) => {
    const next = { lat: Number(lat), lng: Number(lng) };
    setCoords(next);
    if (mapRef.current && markerRef.current) {
      markerRef.current.setLatLng([next.lat, next.lng]);
      mapRef.current.setView([next.lat, next.lng], Math.max(mapRef.current.getZoom(), 16), {
        animate: true,
      });
    }
    if (shouldGeocode) {
      const reqId = ++geocodeReqIdRef.current;
      manualAddressEditRef.current = false;
      setGeocoding(true);
      const text = await reverseGeocode(next.lat, next.lng);
      if (reqId === geocodeReqIdRef.current) {
        if (text && !manualAddressEditRef.current) {
          setAddress(text);
        }
        setGeocoding(false);
      }
    }
  }, []);

  const handleUseCurrentLocation = useCallback(() => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Location is not supported by your browser.');
      return;
    }
    setLocating(true);

    const onSuccess = async (pos) => {
      const { latitude, longitude } = pos.coords;
      await movePin(latitude, longitude, true);
      setLocating(false);
    };

    const onFinalError = (err) => {
      setLocating(false);
      if (err.code === 1) {
        setLocationError(
          'Location permission denied. Please allow location access in browser settings or tap on the map.'
        );
      } else if (err.code === 3) {
        setLocationError('Location request timed out. Please move near a window or tap on the map.');
      } else {
        setLocationError(
          'Your device could not determine its location right now. Please search above or tap on the map.'
        );
      }
    };

    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (err) => {
        if (err.code === 1) {
          onFinalError(err);
          return;
        }
        // Fallback to faster Wi-Fi / network location when high-accuracy GPS times out indoors
        navigator.geolocation.getCurrentPosition(onSuccess, onFinalError, {
          enableHighAccuracy: false,
          timeout: 12000,
          maximumAge: 60000,
        });
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
    );
  }, [movePin]);

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      lastInitialIdRef.current = null;
      geocodeReqIdRef.current += 1;
      setLocating(false);
      setGeocoding(false);
      return;
    }

    const currentInitialId = initial?.id ?? null;
    const justOpened = !wasOpenRef.current;
    const switchedRecord = lastInitialIdRef.current !== currentInitialId;
    if (!justOpened && !switchedRecord) return;

    wasOpenRef.current = true;
    lastInitialIdRef.current = currentInitialId;
    manualAddressEditRef.current = false;
    geocodeReqIdRef.current += 1;

    const startCoords = initial?.coords?.lat
      ? initial.coords
      : defaultCoords?.lat
      ? defaultCoords
      : DEFAULT_CENTER;

    setLabel(initial?.label || 'Home');
    setAddress(initial?.address || '');
    setLandmark(initial?.landmark || '');
    setDeliveryPhone(initial?.deliveryPhone || defaultDeliveryPhone || '');
    setIsDefault(Boolean(initial?.isDefault));
    setCoords(startCoords);
    setSearchQuery('');
    setSearchResults([]);
    setSearchEmpty(false);
    setSearchError('');
    setLocationError('');
    setError('');
  }, [open, initial, defaultDeliveryPhone, defaultCoords]);

  const runSearch = useCallback(
    async (rawQuery) => {
      const q = rawQuery.trim();
      if (searchAbortRef.current) {
        searchAbortRef.current.abort();
        searchAbortRef.current = null;
      }
      if (!q) {
        searchReqIdRef.current += 1;
        setSearchResults([]);
        setSearchEmpty(false);
        setSearchError('');
        setSearching(false);
        return;
      }
      const controller = new AbortController();
      searchAbortRef.current = controller;
      const reqId = ++searchReqIdRef.current;
      setSearching(true);
      setSearchEmpty(false);
      setSearchError('');
      const { results, error: err, aborted } = await searchPlaces(
        q,
        defaultCoords || coords,
        controller.signal
      );
      if (aborted || reqId !== searchReqIdRef.current) return;
      setSearchResults(results);
      setSearchError(err);
      setSearchEmpty(!err && results.length === 0);
      setSearching(false);
    },
    [defaultCoords, coords]
  );

  // Live debounced autocomplete while typing (shows dropdown directly)
  useEffect(() => {
    if (!open) return;
    const q = searchQuery.trim();
    if (q.length < 3) {
      if (searchAbortRef.current) {
        searchAbortRef.current.abort();
        searchAbortRef.current = null;
      }
      setSearchResults([]);
      setSearchEmpty(false);
      setSearchError('');
      setSearching(false);
      return;
    }
    const timer = window.setTimeout(() => {
      runSearch(q);
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, searchQuery]);

  // Initialize Leaflet map when modal opens
  useEffect(() => {
    if (!open) return;

    let timer;
    const init = () => {
      if (!window.L || !mapContainerRef.current) {
        timer = window.setTimeout(init, 150);
        return;
      }
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      const startCoords = initial?.coords?.lat
        ? initial.coords
        : defaultCoords?.lat
        ? defaultCoords
        : DEFAULT_CENTER;

      const map = window.L.map(mapContainerRef.current, {
        center: [startCoords.lat, startCoords.lng],
        zoom: 15,
        zoomControl: true,
      });

      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);

      const marker = window.L.marker([startCoords.lat, startCoords.lng], {
        draggable: true,
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        movePin(pos.lat, pos.lng, true);
      });

      map.on('click', (e) => {
        movePin(e.latlng.lat, e.latlng.lng, true);
      });

      mapRef.current = map;
      markerRef.current = marker;

      window.setTimeout(() => {
        map.invalidateSize();
      }, 200);
      window.setTimeout(() => {
        map.invalidateSize();
      }, 450);

      if (autoLocate && !initial) {
        handleUseCurrentLocation();
      }
    };

    init();

    return () => {
      if (timer) window.clearTimeout(timer);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  async function handleSearch(e) {
    e.preventDefault();
    await runSearch(searchQuery);
  }

  async function handleSelectSearchResult(item) {
    searchReqIdRef.current += 1;
    setSearchResults([]);
    setSearchEmpty(false);
    setSearchError('');
    setSearchQuery('');
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      geocodeReqIdRef.current += 1;
      manualAddressEditRef.current = false;
      setGeocoding(false);
      setAddress(item.display_name || '');
      await movePin(lat, lng, false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!label.trim()) {
      setError('Please enter a name for this location (e.g. Home, Office).');
      return;
    }
    if (!address.trim()) {
      setError('Please pick a location on the map or enter the full address.');
      return;
    }
    setBusy(true);
    try {
      await onSave({
        label: label.trim(),
        address: address.trim(),
        landmark: landmark.trim(),
        deliveryPhone: deliveryPhone.trim(),
        isDefault,
        coords,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save address.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-surface shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 border-b border-line px-5 pb-3 pt-3 sm:px-6 sm:pt-5">
          <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-line sm:hidden" />
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink sm:text-xl">
              {initial ? 'Edit Location' : 'Add Delivery Location'}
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

        {/* Scrollable Body */}
        <div className="overflow-y-auto px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4 sm:px-6">
          {/* Search + Live Dropdown Row */}
          <div className="relative z-[1100]">
            <form onSubmit={handleSearch} className="relative flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  autoComplete="off"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search area, colony, road in Agra..."
                  className="w-full rounded-xl border border-line bg-paper py-2.5 pl-9 pr-8 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
                />
                {searching && (
                  <span className="pointer-events-none absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center justify-center">
                    <Loader2 className="h-4 w-4 animate-spin text-muted" />
                  </span>
                )}
                {!searching && searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      if (searchAbortRef.current) searchAbortRef.current.abort();
                      setSearchQuery('');
                      setSearchResults([]);
                      setSearchEmpty(false);
                      setSearchError('');
                    }}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={searching}
                className="shrink-0 rounded-xl bg-ink px-3.5 py-2 text-xs font-semibold text-paper hover:bg-ink/90 disabled:opacity-60"
              >
                {searching ? '…' : 'Find'}
              </button>
            </form>

            {(searchResults.length > 0 || searchEmpty || searchError) && (
              <div className="absolute left-0 right-0 top-full z-[1200] mt-1.5 max-h-60 overflow-y-auto rounded-2xl border border-line bg-surface shadow-2xl">
                {searchError && (
                  <div className="px-3.5 py-3 text-xs font-medium text-amber-800 dark:text-amber-300">
                    {searchError}
                  </div>
                )}

                {searchEmpty && (
                  <div className="px-3.5 py-3 text-xs text-muted">
                    No matching location found. Try adding your city (e.g. Agra) or tap on the map.
                  </div>
                )}

                {searchResults.length > 0 && (
                  <div className="divide-y divide-line">
                    {searchResults.map((item) => (
                      <button
                        key={item.place_id}
                        type="button"
                        onClick={() => handleSelectSearchResult(item)}
                        className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left text-xs text-ink transition hover:bg-paper"
                      >
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-vermilion" />
                        <div className="min-w-0">
                          {item.title && (
                            <div className="truncate font-bold text-ink">{item.title}</div>
                          )}
                          <div className="line-clamp-2 text-[11px] text-muted">
                            {item.display_name}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Interactive Map */}
          <div className="relative isolate z-0 mt-3 overflow-hidden rounded-2xl border border-line bg-line/40">
            <div ref={mapContainerRef} className="h-48 w-full sm:h-52" />
            {(locating || geocoding) && (
              <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center bg-paper/60 backdrop-blur-[2px]">
                <BucketLoader
                  size={64}
                  label={locating ? 'Fetching current location' : 'Finding address'}
                  className="drop-shadow-md"
                />
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={locating}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-vermilion/30 bg-vermilion/[0.06] px-4 py-3.5 text-sm font-bold text-vermilion shadow-xs transition active:scale-[0.99] hover:bg-vermilion/[0.11] disabled:cursor-wait disabled:opacity-80"
          >
            {locating || geocoding ? (
              <BucketLoader size={24} label={locating ? 'Fetching location' : 'Finding address'} />
            ) : (
              <>
                <LocateFixed className="h-4 w-4" />
                <span>Use my current location</span>
              </>
            )}
          </button>

          <p className="mt-1.5 text-[11px] text-muted">
            Tap anywhere on the map or drag the pin to set your exact spot.
          </p>

          {locationError && (
            <div className="mt-2 rounded-xl border border-amber-300/70 bg-amber-50 px-3 py-2 text-xs text-amber-950">
              {locationError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            {/* Location Name */}
            <div>
              <label htmlFor="addr-label" className="block text-xs font-semibold text-muted">
                Location Name
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {PRESET_LABELS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setLabel(item)}
                    className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
                      label === item
                        ? 'border-ink bg-ink text-paper'
                        : 'border-line bg-paper text-muted hover:text-ink'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <input
                id="addr-label"
                type="text"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Home, Office, Hostel"
                className="mt-2 w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor="addr-text" className="block text-xs font-semibold text-muted">
                Full Address
              </label>
              <textarea
                id="addr-text"
                rows={2}
                required
                value={address}
                onChange={(e) => {
                  manualAddressEditRef.current = true;
                  setAddress(e.target.value);
                }}
                placeholder="House / flat no., building, street, area"
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="addr-landmark"
                  className="block text-xs font-semibold text-muted"
                >
                  Landmark (optional)
                </label>
                <input
                  id="addr-landmark"
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near park, shop..."
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="addr-phone" className="block text-xs font-semibold text-muted">
                  Delivery Phone
                </label>
                <input
                  id="addr-phone"
                  type="tel"
                  value={deliveryPhone}
                  onChange={(e) => setDeliveryPhone(e.target.value)}
                  placeholder="10-digit number"
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="h-4 w-4 rounded border-line text-vermilion focus:ring-vermilion"
              />
              <span>Set as active delivery location</span>
            </label>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-vermilion py-3.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.99] hover:bg-vermilion-dark disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {busy ? 'Saving...' : initial ? 'Update Location' : 'Save Location'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
