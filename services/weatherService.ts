import type { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import type { UserLocation } from './locationService';
import { KEYS, readJSON, writeJSON } from './storage';

export interface Weather {
  temp: number;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}

interface Cache {
  at: number;
  lat: number;
  lon: number;
  temp: number;
  code: number;
  isDay: boolean;
}

const FRESH_MS = 45 * 60000;
/** Çevrimdışıyken bundan eski hava durumu gösterilmez */
const STALE_MS = 3 * 3600000;

/** WMO hava kodu → Türkçe açıklama ve simge */
export function describeWeather(code: number, isDay: boolean): Pick<Weather, 'label' | 'icon'> {
  if (code === 0) return { label: 'Açık', icon: isDay ? 'sunny-outline' : 'moon-outline' };
  if (code <= 2) return { label: 'Parçalı bulutlu', icon: isDay ? 'partly-sunny-outline' : 'cloudy-night-outline' };
  if (code === 3) return { label: 'Bulutlu', icon: 'cloud-outline' };
  if (code <= 48) return { label: 'Sisli', icon: 'cloud-outline' };
  if (code <= 57) return { label: 'Çiseleme', icon: 'rainy-outline' };
  if (code <= 67) return { label: 'Yağmurlu', icon: 'rainy-outline' };
  if (code <= 77) return { label: 'Karlı', icon: 'snow-outline' };
  if (code <= 82) return { label: 'Sağanak', icon: 'rainy-outline' };
  if (code <= 86) return { label: 'Kar sağanağı', icon: 'snow-outline' };
  return { label: 'Fırtınalı', icon: 'thunderstorm-outline' };
}

const near = (c: Cache, loc: UserLocation) => Math.abs(c.lat - loc.latitude) < 0.2 && Math.abs(c.lon - loc.longitude) < 0.2;
const toWeather = (c: Cache): Weather => ({ temp: Math.round(c.temp), ...describeWeather(c.code, c.isDay) });

/** Open-Meteo (anahtar gerektirmez). Konum ~1 km'ye yuvarlanarak gönderilir; 45 dk önbelleklenir. Alınamazsa null. */
export async function getWeather(loc: UserLocation): Promise<Weather | null> {
  const cached = await readJSON<Cache>(KEYS.weather);
  const usable = cached && near(cached, loc) ? cached : null;
  if (usable && Date.now() - usable.at < FRESH_MS) return toWeather(usable);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude.toFixed(2)}&longitude=${loc.longitude.toFixed(2)}&current=temperature_2m,weather_code,is_day`, { signal: controller.signal });
    if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
    const cur = ((await res.json()) as { current?: { temperature_2m?: number; weather_code?: number; is_day?: number } }).current;
    if (typeof cur?.temperature_2m !== 'number' || typeof cur.weather_code !== 'number') throw new Error('Open-Meteo: beklenmeyen yanıt');
    const next: Cache = { at: Date.now(), lat: loc.latitude, lon: loc.longitude, temp: cur.temperature_2m, code: cur.weather_code, isDay: cur.is_day !== 0 };
    await writeJSON(KEYS.weather, next);
    return toWeather(next);
  } catch (e) {
    console.warn('[hava]', e instanceof Error ? e.message : e);
    return usable && Date.now() - usable.at < STALE_MS ? toWeather(usable) : null;
  } finally {
    clearTimeout(timer);
  }
}

/** refreshKey değişince (ör. saat başı) yeniden bakar. */
export function useWeather(loc: UserLocation, refreshKey: number): Weather | null {
  const [weather, setWeather] = useState<Weather | null>(null);
  useEffect(() => {
    let alive = true;
    void getWeather(loc).then((w) => alive && setWeather(w));
    return () => {
      alive = false;
    };
  }, [loc.latitude, loc.longitude, refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps
  return weather;
}
