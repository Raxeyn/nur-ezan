import * as Location from 'expo-location';

export interface UserLocation {
  latitude: number;
  longitude: number;
  label: string;
}

/** İstanbul — konum izni verilmezse varsayılan */
export const DEFAULT_LOCATION: UserLocation = { latitude: 41.0082, longitude: 28.9784, label: 'İstanbul' };

export async function requestLocationPermission(): Promise<boolean> {
  const current = await Location.getForegroundPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const res = await Location.requestForegroundPermissionsAsync();
  return res.granted;
}

/** Pil dostu: önce son bilinen konum, yoksa düşük doğrulukta tek seferlik konum. */
export async function getCurrentLocation(): Promise<UserLocation | null> {
  const ok = await requestLocationPermission();
  if (!ok) return null;
  try {
    const pos =
      (await Location.getLastKnownPositionAsync({ maxAge: 6 * 60 * 60 * 1000 })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
    const { latitude, longitude } = pos.coords;
    let label = `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
    try {
      const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (place) {
        const parts = [place.district ?? place.subregion, place.city ?? place.region].filter(Boolean);
        if (parts.length) label = Array.from(new Set(parts)).join(', ');
      }
    } catch {
      // çevrimdışı: koordinat etiketi kalsın
    }
    return { latitude, longitude, label };
  } catch {
    return null;
  }
}
