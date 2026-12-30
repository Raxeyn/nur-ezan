import type { TrackerState } from './prayerTracker';
import { addDays, isPrayed, kazaTotal, TRACKED, type TrackedPrayer } from './prayerTracker';

/** Hatim ve kaza planları ile namaz raporu: yalnızca hesap; kayıt ve ekran dışarıda. */
export const MUSHAF_PAGES = 604;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const int = (v: unknown, min: number, max: number, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : fallback);

/** b − a, gün olarak */
export function daysBetween(a: string, b: string): number {
  const at = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((at(b) - at(a)) / 86400000);
}

export interface HatimPlan {
  start: string;
  target: string;
  /** Okunan son sayfa (0 = başlanmadı) */
  page: number;
  /** Günün başındaki sayfa: günlük pay gün içinde değişmesin */
  day: string;
  dayStart: number;
  /** Biten hatim sayısı */
  done: number;
}

export function normalizeHatim(raw: unknown): HatimPlan | null {
  const r = raw as Partial<HatimPlan> | null;
  if (!r || typeof r !== 'object' || !DATE.test(String(r.start)) || !DATE.test(String(r.target)) || r.target! < r.start!) return null;
  const page = int(r.page, 0, MUSHAF_PAGES, 0);
  return { start: r.start!, target: r.target!, page, day: DATE.test(String(r.day)) ? r.day! : r.start!, dayStart: int(r.dayStart, 0, page, page), done: int(r.done, 0, 9999, 0) };
}

export const newHatim = (today: string, days: number, done = 0): HatimPlan => ({ start: today, target: addDays(today, days - 1), page: 0, day: today, dayStart: 0, done });

export function setHatimPage(p: HatimPlan, today: string, page: number): HatimPlan {
  const next = int(page, 0, MUSHAF_PAGES, p.page);
  const base = p.day === today ? p.dayStart : p.page;
  return { ...p, page: next, day: today, dayStart: Math.min(base, next), done: p.done + (next === MUSHAF_PAGES && p.page < MUSHAF_PAGES ? 1 : 0) - (p.page === MUSHAF_PAGES && next < MUSHAF_PAGES ? 1 : 0) };
}

export function hatimStatus(p: HatimPlan, today: string) {
  const dayStart = p.day === today ? p.dayStart : p.page;
  const daysLeft = Math.max(1, daysBetween(today, p.target) + 1);
  const goal = Math.ceil((MUSHAF_PAGES - dayStart) / daysLeft);
  const goalPage = Math.min(MUSHAF_PAGES, dayStart + goal);
  const total = daysBetween(p.start, p.target) + 1;
  // Dün akşam itibarıyla olması gereken yer
  const expected = Math.floor((MUSHAF_PAGES * Math.min(total, Math.max(0, daysBetween(p.start, today)))) / total);
  return { daysLeft, goal, goalPage, read: p.page - dayStart, left: Math.max(0, goalPage - p.page), ratio: p.page / MUSHAF_PAGES, behind: Math.max(0, expected - p.page), late: today > p.target && p.page < MUSHAF_PAGES, finished: p.page >= MUSHAF_PAGES };
}

export interface KazaPlan {
  start: string;
  perDay: number;
  /** Plan başladığındaki toplam kılınan kaza */
  base: number;
}

export function normalizeKazaPlan(raw: unknown): KazaPlan | null {
  const r = raw as Partial<KazaPlan> | null;
  if (!r || typeof r !== 'object' || !DATE.test(String(r.start))) return null;
  return { start: r.start!, perDay: int(r.perDay, 1, 60, 5), base: int(r.base, 0, 999999, 0) };
}

export function kazaPlanStatus(p: KazaPlan, t: TrackerState, today: string) {
  const left = kazaTotal(t);
  const done = Math.max(0, t.kazaDone - p.base);
  const due = Math.max(1, daysBetween(p.start, today) + 1) * p.perDay;
  const days = Math.ceil(left / p.perDay);
  return { left, done, todayLeft: Math.min(left, Math.max(0, due - done)), ahead: Math.max(0, done - due), days, finish: left ? addDays(today, days - 1) : null };
}

export interface PrayerReport {
  /** Beklenen vakit sayısı (muaf ve henüz gelmemiş günler hariç) */
  expected: number;
  prayed: number;
  jamaah: number;
  kaza: number;
  fullDays: number;
  byPrayer: Record<TrackedPrayer, { prayed: number; expected: number }>;
}

export const firstDay = (t: TrackerState): string | null => Object.keys(t.days).sort()[0] ?? null;

/** Kayıtların başladığı günden önce ve bugünden sonra sayılmaz; bugünün işaretlenmemiş vakitleri eksik sayılmaz. */
export function reportOf(t: TrackerState, from: string, to: string, today: string): PrayerReport {
  const out: PrayerReport = { expected: 0, prayed: 0, jamaah: 0, kaza: 0, fullDays: 0, byPrayer: Object.fromEntries(TRACKED.map((p) => [p, { prayed: 0, expected: 0 }])) as PrayerReport['byPrayer'] };
  const first = firstDay(t);
  if (!first) return out;
  const end = to < today ? to : today;
  for (let d = from > first ? from : first; d <= end; d = addDays(d, 1)) {
    let n = 0;
    for (const p of TRACKED) {
      const m = t.days[d]?.[p];
      if (m === 'muaf' || (d === today && !m)) continue;
      out.expected++;
      out.byPrayer[p].expected++;
      if (!isPrayed(m)) continue;
      n++;
      out.prayed++;
      out.byPrayer[p].prayed++;
      if (m === 'cemaat') out.jamaah++;
      if (m === 'kaza') out.kaza++;
    }
    if (n === TRACKED.length) out.fullDays++;
  }
  return out;
}

/** Beş vaktin tamamının kılındığı en uzun ardışık gün sayısı (tamamen muaf günler atlanır). */
export function bestStreak(t: TrackerState): number {
  let best = 0;
  let n = 0;
  let prev = '';
  for (const d of Object.keys(t.days).sort()) {
    const marks = TRACKED.map((p) => t.days[d][p]);
    if (prev && daysBetween(prev, d) > 1) n = 0;
    prev = d;
    if (marks.every((m) => m === 'muaf')) continue;
    n = marks.every((m) => isPrayed(m) || m === 'muaf') ? n + 1 : 0;
    best = Math.max(best, n);
  }
  return best;
}

export const percent = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
