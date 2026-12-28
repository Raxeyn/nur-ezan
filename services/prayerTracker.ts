import { ADHAN_PRAYERS, type PrayerKey } from '@/constants/prayers';
import { toDate, ymd, type DayTimes } from './prayerTimeService';
import { KEYS, readJSON, writeJSON } from './storage';

/** Takip edilen beş vakit (Güneş hariç) */
export type TrackedPrayer = Exclude<PrayerKey, 'gunes'>;
export const TRACKED = ADHAN_PRAYERS as TrackedPrayer[];

/** Takip ekranında "İmsak" yerine namazın adı kullanılır */
export const NAMAZ_LABELS: Record<TrackedPrayer, string> = { imsak: 'Sabah', ogle: 'Öğle', ikindi: 'İkindi', aksam: 'Akşam', yatsi: 'Yatsı' };

/**
 * kilindi = vaktinde · cemaat = cemaatle · kaza = vakti geçince kaza edildi · kilinmadi = kaza borcuna yazılır
 * muaf = özel gün; borç yazılmaz, seriyi bozmaz
 */
export type PrayerMark = 'kilindi' | 'cemaat' | 'kaza' | 'kilinmadi' | 'muaf';
export const MARK_LABELS: Record<PrayerMark, string> = {
  kilindi: 'Kılındı',
  cemaat: 'Cemaatle kılındı',
  kaza: 'Kaza edildi',
  kilinmadi: 'Kılınmadı',
  muaf: 'Muaf',
};

export type KazaKey = TrackedPrayer | 'vitir';
export const KAZA_ORDER: KazaKey[] = [...TRACKED, 'vitir'];
export const KAZA_LABELS: Record<KazaKey, string> = { ...NAMAZ_LABELS, vitir: 'Vitir' };

export type DayMarks = Partial<Record<TrackedPrayer, PrayerMark>>;

export interface TrackerState {
  /** YYYY-MM-DD → vakit işaretleri */
  days: Record<string, DayMarks>;
  /** Kalan kaza borcu */
  kaza: Record<KazaKey, number>;
  /** Bugüne kadar kılınan kaza sayısı */
  kazaDone: number;
}

export const MAX_KAZA = 99999;
/** İşaretler en fazla bu kadar gün saklanır */
const KEEP_DAYS = 400;
const MARKS = Object.keys(MARK_LABELS) as PrayerMark[];

export function emptyTracker(): TrackerState {
  return { days: {}, kaza: { imsak: 0, ogle: 0, ikindi: 0, aksam: 0, yatsi: 0, vitir: 0 }, kazaDone: 0 };
}

const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(MAX_KAZA, Math.max(0, Math.floor(v))) : 0);

/** Bozuk / eksik kayıtları temizler. */
export function normalizeTracker(raw: Partial<TrackerState> | null | undefined): TrackerState {
  const out = emptyTracker();
  if (!raw || typeof raw !== 'object') return out;
  for (const k of KAZA_ORDER) out.kaza[k] = count(raw.kaza?.[k]);
  out.kazaDone = count(raw.kazaDone);
  const dates = Object.keys(raw.days ?? {})
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort()
    .slice(-KEEP_DAYS);
  for (const d of dates) {
    const marks: DayMarks = {};
    for (const p of TRACKED) {
      const m = raw.days?.[d]?.[p];
      if (m && MARKS.includes(m)) marks[p] = m;
    }
    if (Object.keys(marks).length) out.days[d] = marks;
  }
  return out;
}

export const isPrayed = (m: PrayerMark | undefined) => m === 'kilindi' || m === 'cemaat' || m === 'kaza';

/** Bir vakti işaretler (null = işareti kaldır). "Kılınmadı" kaza borcunu 1 artırır, geri alınca azaltır. */
export function applyMark(s: TrackerState, date: string, prayer: TrackedPrayer, mark: PrayerMark | null): TrackerState {
  const prev = s.days[date]?.[prayer];
  if ((prev ?? null) === mark) return s;
  const day: DayMarks = { ...s.days[date] };
  if (mark) day[prayer] = mark;
  else delete day[prayer];
  const days = { ...s.days };
  if (Object.keys(day).length) days[date] = day;
  else delete days[date];
  const delta = (mark === 'kilinmadi' ? 1 : 0) - (prev === 'kilinmadi' ? 1 : 0);
  return { ...s, days, kaza: delta ? { ...s.kaza, [prayer]: count(s.kaza[prayer] + delta) } : s.kaza };
}

/** Kaza borcunu elle değiştirir. */
export function adjustKaza(s: TrackerState, key: KazaKey, delta: number): TrackerState {
  return { ...s, kaza: { ...s.kaza, [key]: count(s.kaza[key] + delta) } };
}

/** Bir kaza namazı kılındı: borçtan düşer, toplam kılınana eklenir. */
export function completeKaza(s: TrackerState, key: KazaKey): TrackerState {
  if (s.kaza[key] <= 0) return s;
  return { ...adjustKaza(s, key, -1), kazaDone: count(s.kazaDone + 1) };
}

/** Kılınmayan süreden yaklaşık borç (yıl = 365, ay = 30 gün; her gün için birer vakit). */
export function kazaDays(years: number, months: number): number {
  return Math.max(0, years) * 365 + Math.max(0, months) * 30;
}

export function addKazaDays(s: TrackerState, days: number, withVitir: boolean): TrackerState {
  const kaza = { ...s.kaza };
  for (const k of KAZA_ORDER) if (k !== 'vitir' || withVitir) kaza[k] = count(kaza[k] + days);
  return { ...s, kaza };
}

export const kazaTotal = (s: TrackerState) => KAZA_ORDER.reduce((n, k) => n + s.kaza[k], 0);

export function prayedCount(marks: DayMarks | undefined): number {
  return TRACKED.filter((p) => isPrayed(marks?.[p])).length;
}

type DayStatus = 'tam' | 'muaf' | 'eksik';
function dayStatus(marks: DayMarks | undefined): DayStatus {
  if (!marks) return 'eksik';
  if (TRACKED.some((p) => !isPrayed(marks[p]) && marks[p] !== 'muaf')) return 'eksik';
  return prayedCount(marks) > 0 ? 'tam' : 'muaf';
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return ymd(new Date(y, m - 1, d + n, 12));
}

/** Beş vaktin tamamının kılındığı ardışık gün sayısı. Bugün henüz tamamlanmadıysa seriyi bozmaz; muaf günler atlanır. */
export function streakOf(s: TrackerState, today: string): number {
  let n = 0;
  let date = dayStatus(s.days[today]) === 'eksik' ? addDays(today, -1) : today;
  for (let i = 0; i <= KEEP_DAYS; i++) {
    const st = dayStatus(s.days[date]);
    if (st === 'eksik') break;
    if (st === 'tam') n++;
    date = addDays(date, -1);
  }
  return n;
}

/** Tarihin içinde bulunduğu haftanın günleri (Pazartesi başlar). */
export function weekOf(date: string): string[] {
  const [y, m, d] = date.split('-').map(Number);
  const dow = (new Date(y, m - 1, d, 12).getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => addDays(date, i - dow));
}

/** Vakit girdi mi? Geçmiş günlerde her zaman; bugün için vakit saatine bakılır (saat yoksa işaretlemeye izin verilir). */
export function hasStarted(date: string, prayer: TrackedPrayer, day: DayTimes | undefined, now = new Date()): boolean {
  const today = ymd(now);
  if (date !== today) return date < today;
  return !day || toDate(date, day.times[prayer]).getTime() <= now.getTime();
}

/** Gece yarısından sonra imsaka kadar kılınan yatsı bir önceki güne aittir. */
export function dateForPrayer(prayer: TrackedPrayer, imsakToday: string | undefined, now = new Date()): string {
  const today = ymd(now);
  const beforeImsak = imsakToday ? now.getTime() < toDate(today, imsakToday).getTime() : now.getHours() < 4;
  return prayer === 'yatsi' && beforeImsak ? addDays(today, -1) : today;
}

export async function loadTracker(): Promise<TrackerState> {
  return normalizeTracker(await readJSON<Partial<TrackerState>>(KEYS.tracker));
}

export function saveTracker(s: TrackerState): Promise<void> {
  return writeJSON(KEYS.tracker, s);
}
