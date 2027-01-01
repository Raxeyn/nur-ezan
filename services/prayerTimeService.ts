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
    const json = (await res.json()) as { data?: AladhanDay[] };
    if (!Array.isArray(json.data)) throw new Error('AlAdhan: beklenmeyen yanıt');
    const out: DayTimes[] = [];
    for (const d of json.data) {
      try {
        const [dd, mm, yyyy] = d.date.gregorian.date.split('-');
        const times = {} as Record<PrayerKey, string>;
        for (const key of PRAYER_ORDER) times[key] = normalizeTime(d.timings[API_KEY_MAP[key]]);
        const hm = d.date.hijri.month.number;
        out.push({
          date: `${yyyy}-${mm}-${dd}`,
          times,
          hijri: { day: Number(d.date.hijri.day), month: hm, monthName: HIJRI_MONTHS_TR[hm - 1] ?? '', year: Number(d.date.hijri.year) },
        });
      } catch {
        // bozuk tek bir gün tüm ayı düşürmesin
      }
    }
    return out.filter(isValidDay);
  } finally {
    clearTimeout(timer);
  }
}

/** "05:12 (+03)" → "05:12"; geçersizse "" (isValidDay eler). */
function normalizeTime(raw: string | undefined): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(raw ?? '');
  return m ? `${pad(Number(m[1]))}:${m[2]}` : '';
}

function isValidDay(d: DayTimes | null | undefined): d is DayTimes {
  if (!d || typeof d.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d.date) || !d.times || !d.hijri) return false;
  return PRAYER_ORDER.every((k) => /^\d{2}:\d{2}$/.test(d.times[k] ?? ''));
}

function sameArea(a: UserLocation, b: UserLocation): boolean {
  return Math.abs(a.latitude - b.latitude) <= 0.2 && Math.abs(a.longitude - b.longitude) <= 0.2;
}

/**
 * Bugünden itibaren 30 günlük vakitleri çeker ve önbelleğe yazar.
 * Ay sonunda ikinci ay isteği düşerse eldeki günlerle (ve aynı bölgedeki eski önbellekle) devam eder;
 * bugünün vakti alınamıyorsa hata fırlatır ve mevcut önbelleğe dokunmaz.
 */
export async function fetchAndCache30Days(loc: UserLocation): Promise<PrayerCache> {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const [a, b] = await Promise.allSettled([
    fetchMonth(loc, now.getFullYear(), now.getMonth() + 1),
    fetchMonth(loc, next.getFullYear(), next.getMonth() + 1),
  ]);
  const fetched = [...(a.status === 'fulfilled' ? a.value : []), ...(b.status === 'fulfilled' ? b.value : [])];
  const today = ymd(now);

  let previous: DayTimes[] = [];
  try {
    const old = await loadCache();
    if (old && sameArea(old.location, loc)) previous = old.days;
  } catch {
    // eski önbellek okunamadı — yok say
  }
  const byDate = new Map<string, DayTimes>();
  for (const d of previous) byDate.set(d.date, d);
  for (const d of fetched) byDate.set(d.date, d);
  const days = [...byDate.values()]
    .filter((d) => d.date >= today)
    .sort((x, y) => (x.date < y.date ? -1 : 1))
    .slice(0, 30);

  if (days[0]?.date !== today) {
    throw a.status === 'rejected' ? a.reason : new Error('Bugünün vakitleri alınamadı');
  }
  const cache: PrayerCache = { location: loc, fetchedAt: Date.now(), days };
  await writeJSON(KEYS.prayerCache, cache);
  return cache;
}

/** Önbelleği okur; bozuk veriyi eler, dünden eski günleri atar. Yapı geçersizse null. */
export async function loadCache(): Promise<PrayerCache | null> {
  const raw = await readJSON<PrayerCache>(KEYS.prayerCache);
  if (!raw || !Array.isArray(raw.days) || !raw.location || typeof raw.location.latitude !== 'number') return null;
  const keepFrom = ymd(new Date(Date.now() - 86400000));
  const days = raw.days.filter((d) => isValidDay(d) && d.date >= keepFrom);
  return { location: raw.location, fetchedAt: Number(raw.fetchedAt) || 0, days };
}

/** Önbellek 7 günden eskiyse, 10 günden az veri kaldıysa veya konum ~5 km değiştiyse yenilenmeli. */
export function cacheNeedsRefresh(cache: PrayerCache | null, loc?: UserLocation | null): boolean {
  if (!cache || cache.days.length === 0) return true;
  const today = ymd(new Date());
  if (!cache.days.some((d) => d.date === today)) return true;
  const remaining = cache.days.filter((d) => d.date >= today).length;
  if (remaining < 10) return true;
  if (Date.now() - cache.fetchedAt > 7 * 86400000) return true;
  if (loc) {
    const dLat = Math.abs(loc.latitude - cache.location.latitude);
    const dLon = Math.abs(loc.longitude - cache.location.longitude);
    if (dLat > MOVED_DEG || dLon > MOVED_DEG) return true;
  }
  return false;
}

/** Bu kadar yer değişince vakitler yeniden alınır (~5 km; vakitte en fazla 12 saniye) */
const MOVED_DEG = 0.05;

/** Kullanıcının vakitlere eklediği dakikalar. Kayıtlı vakitler değişmez; yalnızca gösterilen ve çalan vakit kayar. */
export function applyOffsets(days: DayTimes[], offsets: Record<PrayerKey, number>): DayTimes[] {
  if (PRAYER_ORDER.every((k) => !offsets[k])) return days;
  return days.map((d) => {
    const times = { ...d.times };
    for (const k of PRAYER_ORDER) {
      const [h, m] = d.times[k].split(':').map(Number);
      const t = Math.min(1439, Math.max(0, h * 60 + m + (offsets[k] || 0)));
      times[k] = `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
    }
    return { ...d, times };
  });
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
