import * as Location from 'expo-location';

export interface UserLocation {
  latitude: number;
  longitude: number;
  label: string;
}

/** İstanbul — konum izni verilmezse varsayılan */
export const DEFAULT_LOCATION: UserLocation = { latitude: 41.0082, longitude: 28.9784, label: 'İstanbul' };

/** Konum hiç bulunamadığı için varsayılan (İstanbul) mı kullanılıyor? */
export function isFallbackLocation(loc: UserLocation | null | undefined): boolean {
  return !loc || (loc.latitude === DEFAULT_LOCATION.latitude && loc.longitude === DEFAULT_LOCATION.longitude);
}

/** Kapalı alanda konum hiç gelmeyebilir; bu sürede gelmezse vazgeçilir */
const FIX_TIMEOUT_MS = 12000;
const FRESH_MS = 30 * 60 * 1000;

export async function requestLocationPermission(): Promise<boolean> {
  const current = await Location.getForegroundPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const res = await Location.requestForegroundPermissionsAsync();
  return res.granted;
}

const timeout = <T,>(p: Promise<T>, ms: number): Promise<T | null> => Promise.race([p.catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), ms))]);

/**
 * Pil dostu: yeni bir kayıt varsa o, yoksa düşük doğrulukta tek seferlik konum, o da gelmezse bilinen en son konum.
 * ask: false → izin penceresi açılmaz (uygulama açılırken sessiz denetim).
 */
export async function getCurrentLocation({ ask = true }: { ask?: boolean } = {}): Promise<UserLocation | null> {
  const ok = ask ? await requestLocationPermission() : (await Location.getForegroundPermissionsAsync()).granted;
  if (!ok) return null;
  const pos =
    (await timeout(Location.getLastKnownPositionAsync({ maxAge: FRESH_MS }), 3000)) ??
    (await timeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), FIX_TIMEOUT_MS)) ??
    (await timeout(Location.getLastKnownPositionAsync(), 3000));
  if (!pos) return null;
  const { latitude, longitude } = pos.coords;
  let label = `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
  // Çevrimdışıysa koordinat etiketi kalır
  const place = (await timeout(Location.reverseGeocodeAsync({ latitude, longitude }), 5000))?.[0];
  if (place) {
    const parts = [place.district ?? place.subregion, place.city ?? place.region].filter(Boolean);
    if (parts.length) label = Array.from(new Set(parts)).join(', ');
  }
  return { latitude, longitude, label };
}
