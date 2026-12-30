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

async function searchPlaces(query, biasCoords) {
  const clean = query.trim();
  if (!clean) return { results: [], error: '' };

  const lat = Number(biasCoords?.lat) || DEFAULT_CENTER.lat;
  const lng = Number(biasCoords?.lng) || DEFAULT_CENTER.lng;

  // 1) Try Photon (fast OSM autocomplete, great for partial Indian addresses)
  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(
      clean
    )}&limit=6&lang=en&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`;
    const resp = await fetch(photonUrl, { headers: { Accept: 'application/json' } });
    if (resp.ok) {
      const data = await resp.json();
      const features = Array.isArray(data?.features) ? data.features : [];
      const mapped = features
        .filter((f) => Array.isArray(f?.geometry?.coordinates))
        .map((f, idx) => {
          const [lon, fLat] = f.geometry.coordinates;
          const p = f.properties || {};
          const parts = [
            p.name,
            p.street,
            p.district || p.suburb || p.locality,
            p.city || p.county,
            p.state,
            p.postcode,
          ].filter(Boolean);
          const uniqueParts = [...new Set(parts)];
          return {
            place_id: `ph-${p.osm_id || idx}-${fLat}-${lon}`,
            lat: Number(fLat),
            lon: Number(lon),
            title: p.name || uniqueParts[0] || clean,
            display_name: uniqueParts.join(', ') || clean,
          };
        });
      if (mapped.length > 0) {
        return { results: mapped, error: '' };
      }
    }
  } catch {
    // fall through to Nominatim
  }

  // 2) Fallback: Nominatim scoped to India
  try {
    const hasIndiaHint = /india|agra|delhi|mumbai|jaipur|lucknow|noida|gurgaon/i.test(
      clean
    );
    const nomQuery = hasIndiaHint ? clean : `${clean}, India`;
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&q=${encodeURIComponent(
        nomQuery
      )}&limit=6&addressdetails=1`,
      { headers: { Accept: 'application/json' } }
    );
    if (!resp.ok) {
      return {
        results: [],
        error: 'Location search is temporarily busy. Try again or tap on the map.',
      };
    }
    const data = await resp.json();
    const mapped = (Array.isArray(data) ? data : []).map((item) => ({
      place_id: String(item.place_id),
      lat: Number(item.lat),
      lon: Number(item.lon),
      title: String(item.display_name || '').split(',')[0] || clean,
      display_name: item.display_name || clean,
    }));
    return { results: mapped, error: '' };
  } catch {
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
      if (!q) {
        searchReqIdRef.current += 1;
        setSearchResults([]);
        setSearchEmpty(false);
        setSearchError('');
        setSearching(false);
        return;
      }
      const reqId = ++searchReqIdRef.current;
      setSearching(true);
      setSearchEmpty(false);
      setSearchError('');
      const { results, error: err } = await searchPlaces(q, defaultCoords || coords);
      if (reqId !== searchReqIdRef.current) return;
      setSearchResults(results);
      setSearchError(err);
      setSearchEmpty(!err && results.length === 0);
      setSearching(false);
    },
    [defaultCoords, coords]
  );

  // Live debounced autocomplete while typing
  useEffect(() => {
    if (!open) return;
    const q = searchQuery.trim();
    if (q.length < 3) {
      if (q.length === 0) {
        setSearchResults([]);
        setSearchEmpty(false);
        setSearchError('');
      }
      return;
    }
    const timer = window.setTimeout(() => {
      runSearch(q);
    }, 350);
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
          {/* Search + GPS Row */}
          <form onSubmit={handleSearch} className="relative flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search area, street, landmark..."
                className="w-full rounded-xl border border-line bg-paper py-2 pl-9 pr-8 text-base text-ink focus:border-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion/20 sm:text-sm"
              />
              {searching && (
                <Loader2 className="absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted" />
              )}
              {!searching && searchQuery && (
                <button
                  type="button"
                  onClick={() => {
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

          {searchError && (
            <p className="mt-2 rounded-xl border border-amber-300/70 bg-amber-50 px-3 py-2 text-xs text-amber-950">
              {searchError}
            </p>
          )}

          {searchEmpty && (
            <p className="mt-2 rounded-xl border border-line bg-paper px-3 py-2 text-xs text-muted">
              No matching location found. Try adding your city (e.g. Agra) or tap directly on the map below.
            </p>
          )}

          {searchResults.length > 0 && (
            <div className="mt-2 max-h-56 divide-y divide-line overflow-y-auto rounded-xl border border-line bg-surface shadow-sm">
              {searchResults.map((item) => (
                <button
                  key={item.place_id}
                  type="button"
                  onClick={() => handleSelectSearchResult(item)}
                  className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left text-xs text-ink transition hover:bg-paper"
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

          {/* Interactive Map */}
          <div className="relative mt-3 overflow-hidden rounded-2xl border border-line bg-line/40">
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
