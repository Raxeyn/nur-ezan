import { PRAYER_ORDER, type PrayerKey } from '@/constants/prayers';
import type { UserLocation } from './locationService';
import { KEYS, readJSON, writeJSON } from './storage';

export interface HijriInfo {
  day: number;
  month: number;
  monthName: string;
  year: number;
}

export interface DayTimes {
  /** YYYY-MM-DD (yerel) */
  date: string;
  times: Record<PrayerKey, string>; // "HH:MM"
  hijri: HijriInfo;
}

export interface PrayerCache {
  location: UserLocation;
  fetchedAt: number;
  days: DayTimes[];
}

const HIJRI_MONTHS_TR = ['Muharrem', 'Safer', 'Rebiülevvel', 'Rebiülahir', 'Cemaziyelevvel', 'Cemaziyelahir', 'Recep', 'Şaban', 'Ramazan', 'Şevval', 'Zilkade', 'Zilhicce'];

const API_KEY_MAP: Record<PrayerKey, string> = {
  imsak: 'Fajr', // Diyanet metodunda İmsak = Fajr
  gunes: 'Sunrise',
  ogle: 'Dhuhr',
  ikindi: 'Asr',
  aksam: 'Maghrib',
  yatsi: 'Isha',
};

export const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

interface AladhanDay {
  timings: Record<string, string>;
  date: { gregorian: { date: string }; hijri: { day: string; month: { number: number }; year: string } };
}

async function fetchMonth(loc: UserLocation, year: number, month: number): Promise<DayTimes[]> {
  const url = `https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${loc.latitude}&longitude=${loc.longitude}&method=13`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`AlAdhan ${res.status}`);
    const json = (await res.json()) as { data: AladhanDay[] };
    return json.data.map((d) => {
      const [dd, mm, yyyy] = d.date.gregorian.date.split('-');
      const times = {} as Record<PrayerKey, string>;
      for (const key of PRAYER_ORDER) times[key] = (d.timings[API_KEY_MAP[key]] ?? '00:00').slice(0, 5);
      const hm = d.date.hijri.month.number;
      return {
        date: `${yyyy}-${mm}-${dd}`,
        times,
        hijri: { day: Number(d.date.hijri.day), month: hm, monthName: HIJRI_MONTHS_TR[hm - 1] ?? '', year: Number(d.date.hijri.year) },
      };
    });
  } finally {
    clearTimeout(timer);
  }
}

/** Bugünden itibaren 30 günlük vakitleri çeker ve önbelleğe yazar. */
export async function fetchAndCache30Days(loc: UserLocation): Promise<PrayerCache> {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const [a, b] = await Promise.all([
    fetchMonth(loc, now.getFullYear(), now.getMonth() + 1),
    fetchMonth(loc, next.getFullYear(), next.getMonth() + 1),
  ]);
  const today = ymd(now);
  const days = [...a, ...b].filter((d) => d.date >= today).slice(0, 30);
  const cache: PrayerCache = { location: loc, fetchedAt: Date.now(), days };
  await writeJSON(KEYS.prayerCache, cache);
  return cache;
}

export function loadCache(): Promise<PrayerCache | null> {
  return readJSON<PrayerCache>(KEYS.prayerCache);
}

/** Önbellek 7 günden eskiyse, 10 günden az veri kaldıysa veya konum ~20 km değiştiyse yenilenmeli. */
export function cacheNeedsRefresh(cache: PrayerCache | null, loc?: UserLocation | null): boolean {
  if (!cache || cache.days.length === 0) return true;
  const today = ymd(new Date());
  const remaining = cache.days.filter((d) => d.date >= today).length;
  if (remaining < 10) return true;
  if (Date.now() - cache.fetchedAt > 7 * 86400000) return true;
  if (loc) {
    const dLat = Math.abs(loc.latitude - cache.location.latitude);
    const dLon = Math.abs(loc.longitude - cache.location.longitude);
    if (dLat > 0.2 || dLon > 0.2) return true;
  }
  return false;
}

export function toDate(day: string, hhmm: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  const [h, min] = hhmm.split(':').map(Number);
  return new Date(y, m - 1, d, h, min, 0, 0);
}

export interface PrayerMoment {
  key: PrayerKey;
  at: Date;
  day: DayTimes;
}

/** Önbellekteki tüm vakitleri kronolojik liste olarak döndürür. */
export function flattenMoments(days: DayTimes[]): PrayerMoment[] {
  return days.flatMap((day) => PRAYER_ORDER.map((key) => ({ key, at: toDate(day.date, day.times[key]), day })));
}

export function getTodayTimes(days: DayTimes[], now = new Date()): DayTimes | undefined {
  const t = ymd(now);
  return days.find((d) => d.date === t);
}

/** Şu anki vakit ve bir sonraki vakit. */
export function getCurrentAndNext(days: DayTimes[], now = new Date()): { current?: PrayerMoment; next?: PrayerMoment } {
  const list = flattenMoments(days);
  const idx = list.findIndex((m) => m.at.getTime() > now.getTime());
  if (idx === -1) return { current: list[list.length - 1] };
  return { current: idx > 0 ? list[idx - 1] : undefined, next: list[idx] };
}
