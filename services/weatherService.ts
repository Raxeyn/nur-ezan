import { type IconName } from '@/components/Icon';
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import type { UserLocation } from './locationService';
import { fetchJson, logWarn } from './http';
import { KEYS, readJSON, writeJSON } from './storage';

export interface Weather {
  temp: number;
  label: string;
  icon: IconName;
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

/** MET Norway simge adı (ör. "lightrainshowers_day") → WMO hava kodu */
export function codeOfSymbol(symbol: string): number {
  const s = symbol.replace(/_(day|night|polartwilight)$/, '');
  if (s.includes('thunder')) return 95;
  if (s.includes('snow') || s.includes('sleet')) return s.includes('showers') ? 85 : 73;
  if (s.includes('rain')) return s.includes('showers') ? 80 : s.startsWith('light') ? 53 : 63;
  if (s === 'fog') return 45;
  if (s === 'clearsky') return 0;
  return s === 'cloudy' ? 3 : 2;
}

interface MetResponse {
  properties?: { timeseries?: { time: string; data: { instant: { details: { air_temperature?: number } }; next_1_hours?: { summary: { symbol_code: string } }; next_6_hours?: { summary: { symbol_code: string } } } }[] };
}

/** MET Norway, isteği yapan uygulamanın kendini tanıtmasını şart koşar. */
const USER_AGENT = `Taha/${Constants.expoConfig?.version ?? '1.0'} github.com/Raxeyn/nur-ezan`;

/**
 * MET Norway Locationforecast (anahtar gerektirmez, CC BY 4.0, ticari kullanıma açık). Konum ~1 km'ye yuvarlanarak
 * gönderilir; 45 dk önbelleklenir. Alınamazsa null.
 */
export async function getWeather(loc: UserLocation): Promise<Weather | null> {
  const cached = await readJSON<Cache>(KEYS.weather);
  const usable = cached && near(cached, loc) ? cached : null;
  if (usable && Date.now() - usable.at < FRESH_MS) return toWeather(usable);
  try {
    const res = await fetchJson<MetResponse>(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${loc.latitude.toFixed(2)}&lon=${loc.longitude.toFixed(2)}`, {
      timeoutMs: 10000,
      headers: { 'User-Agent': USER_AGENT },
    });
    const series = res.properties?.timeseries ?? [];
    const cur = series.filter((t) => Date.parse(t.time) <= Date.now()).pop() ?? series[0];
    const temp = cur?.data.instant.details.air_temperature;
    const symbol = (cur?.data.next_1_hours ?? cur?.data.next_6_hours)?.summary.symbol_code;
    if (typeof temp !== 'number' || !symbol) throw new Error('MET Norway: beklenmeyen yanıt');
    const next: Cache = { at: Date.now(), lat: loc.latitude, lon: loc.longitude, temp, code: codeOfSymbol(symbol), isDay: !symbol.endsWith('_night') };
    await writeJSON(KEYS.weather, next);
    return toWeather(next);
  } catch (e) {
    logWarn('hava', e);
    return usable && Date.now() - usable.at < STALE_MS ? toWeather(usable) : null;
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
