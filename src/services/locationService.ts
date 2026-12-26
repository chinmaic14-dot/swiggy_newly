import { GeoLocationState } from '../types';

export const LIVE_LOCATION_STORAGE_KEY = 'truffista_live_location_v1';

export interface LocalityPreset {
  name: string;
  city: string;
  lat: number;
  lng: number;
}

export const LOCALITY_PRESETS: LocalityPreset[] = [
  { name: 'Bengaluru', city: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  { name: 'Indiranagar', city: 'Bengaluru', lat: 12.9719, lng: 77.6412 },
  { name: 'Koramangala', city: 'Bengaluru', lat: 12.9352, lng: 77.6245 },
  { name: 'Bandra West', city: 'Mumbai', lat: 19.0596, lng: 72.8295 },
  { name: 'SoHo', city: 'New York', lat: 40.7233, lng: -74.003 },
  { name: 'Shoreditch', city: 'London', lat: 51.5246, lng: -0.0794 },
  { name: 'Hauz Khas', city: 'New Delhi', lat: 28.5494, lng: 77.2001 },
];

/** Default silent approximate pin (Bengaluru city center, zero API key required) */
export const DEFAULT_LOCATION: GeoLocationState = {
  lat: 12.9716,
  lng: 77.5946,
  accuracy: null,
  locality: 'Bengaluru',
  city: 'Karnataka',
  permission: 'pending',
  lastUpdated: new Date().toISOString(),
  source: 'default',
};

export function loadSavedLocation(): GeoLocationState | null {
  try {
    const raw = localStorage.getItem(LIVE_LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GeoLocationState>;
    if (
      typeof parsed.lat === 'number' &&
      typeof parsed.lng === 'number' &&
      Number.isFinite(parsed.lat) &&
      Number.isFinite(parsed.lng)
    ) {
      return {
        ...DEFAULT_LOCATION,
        ...parsed,
        lat: parsed.lat,
        lng: parsed.lng,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function persistLocation(loc: GeoLocationState): void {
  try {
    localStorage.setItem(LIVE_LOCATION_STORAGE_KEY, JSON.stringify(loc));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Haversine distance in kilometers between two GPS coordinates
 */
export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  return `${km.toFixed(1)} km`;
}

/**
 * Offset a coordinate by kilometers (north/south = latKm, east/west = lngKm)
 * so restaurants cluster realistically around any live user GPS location.
 */
export function applyOffsetCoords(
  baseLat: number,
  baseLng: number,
  offsetLatKm: number,
  offsetLngKm: number
): { lat: number; lng: number } {
  const lat = baseLat + offsetLatKm / 111.32;
  const lng =
    baseLng + offsetLngKm / (111.32 * Math.max(0.2, Math.cos((baseLat * Math.PI) / 180)));
  return { lat, lng };
}

/**
 * Reverse geocode coordinates via OpenStreetMap Nominatim (zero key, zero blocker).
 */
export async function reverseGeocode(
  lat: number,
  lng: number
): Promise<{ locality: string; city: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1`,
      {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
        },
      }
    );
    clearTimeout(timer);
    if (!res.ok) throw new Error('Reverse geocode unavailable');
    const data = await res.json();
    const addr = data?.address || {};
    const locality =
      addr.neighbourhood ||
      addr.suburb ||
      addr.quarter ||
      addr.road ||
      addr.village ||
      addr.town ||
      addr.city_district ||
      'Your Area';
    const city =
      addr.city || addr.town || addr.county || addr.state_district || addr.state || '';
    return { locality, city };
  } catch {
    return {
      locality: `${lat.toFixed(3)}, ${lng.toFixed(3)}`,
      city: 'Live GPS',
    };
  }
}

/**
 * One-shot live browser GPS request using high accuracy.
 */
export function requestLiveLocation(): Promise<GeoLocationState> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Browser geolocation unavailable'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        const { locality, city } = await reverseGeocode(latitude, longitude);
        const fix: GeoLocationState = {
          lat: latitude,
          lng: longitude,
          accuracy: Math.round(accuracy),
          locality,
          city,
          permission: 'granted',
          lastUpdated: new Date().toISOString(),
          source: 'gps',
        };
        persistLocation(fix);
        resolve(fix);
      },
      (err) => {
        reject(err);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 30000,
        timeout: 15000,
      }
    );
  });
}

/**
 * Start continuous real-time GPS tracking via watchPosition.
 * Returns a cleanup stop() function. Never requires any key.
 */
export function watchLiveLocation(
  onFix: (loc: GeoLocationState) => void,
  onError: (err: GeolocationPositionError | Error) => void
): () => void {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    onError(new Error('Browser geolocation unavailable'));
    return () => {};
  }

  let lastGeocodeLat = 0;
  let lastGeocodeLng = 0;
  let lastLocality = '';
  let lastCity = '';
  let active = true;

  const watchId = navigator.geolocation.watchPosition(
    async (position) => {
      if (!active) return;
      const { latitude, longitude, accuracy } = position.coords;

      // Save coordinates immediately before Nominatim returns
      const movedKm =
        lastLocality === ''
          ? 999
          : calculateDistanceKm(lastGeocodeLat, lastGeocodeLng, latitude, longitude);

      let locality = lastLocality || `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;
      let city = lastCity || 'Live GPS';

      const immediateFix: GeoLocationState = {
        lat: latitude,
        lng: longitude,
        accuracy: Math.round(accuracy),
        locality,
        city,
        permission: 'granted',
        lastUpdated: new Date().toISOString(),
        source: 'gps',
      };
      persistLocation(immediateFix);
      onFix(immediateFix);

      // Reverse-geocode only when first fix arrives or user moved > 120m
      if (movedKm > 0.12) {
        lastGeocodeLat = latitude;
        lastGeocodeLng = longitude;
        const geo = await reverseGeocode(latitude, longitude);
        if (!active) return;
        lastLocality = geo.locality;
        lastCity = geo.city;
        const enriched: GeoLocationState = {
          ...immediateFix,
          locality: geo.locality,
          city: geo.city,
          lastUpdated: new Date().toISOString(),
        };
        persistLocation(enriched);
        onFix(enriched);
      }
    },
    (err) => {
      if (!active) return;
      onError(err);
    },
    {
      enableHighAccuracy: true,
      maximumAge: 30000,
      timeout: 15000,
    }
  );

  return () => {
    active = false;
    try {
      navigator.geolocation.clearWatch(watchId);
    } catch {
      // Ignore cleanup errors
    }
  };
}
