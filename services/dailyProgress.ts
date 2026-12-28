import { useSyncExternalStore } from 'react';
import { ymd } from './prayerTimeService';
import { KEYS, readJSON, writeJSON } from './storage';

/** Bir günün Kur'an ve zikir ilerlemesi (namaz ve seri: services/prayerTracker) */
export interface DayProgress {
  /** Okundu işaretlenen ayetler: "sure:ayet" (aynı ayet günde bir kez sayılır) */
  ayahs: string[];
  zikir: number;
}

export interface ProgressState {
  days: Record<string, DayProgress>;
  quranGoal: number;
  zikirGoal: number;
}

export const QURAN_GOALS = [5, 10, 20, 50];
export const ZIKIR_GOALS = [33, 100, 300, 1000];
const KEEP_DAYS = 60;
const EMPTY: DayProgress = { ayahs: [], zikir: 0 };

const goal = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 1 ? Math.min(99999, Math.floor(v)) : fallback);

export function normalizeProgress(raw: Partial<ProgressState> | null | undefined): ProgressState {
  const days: Record<string, DayProgress> = {};
  const src = raw?.days && typeof raw.days === 'object' ? raw.days : {};
  for (const d of Object.keys(src).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort().slice(-KEEP_DAYS)) {
    const v = src[d];
    days[d] = {
      ayahs: Array.isArray(v?.ayahs) ? [...new Set(v.ayahs.filter((a) => /^\d{1,3}:\d{1,3}$/.test(a)))] : [],
      zikir: typeof v?.zikir === 'number' && v.zikir > 0 ? Math.floor(v.zikir) : 0,
    };
  }
  return { days, quranGoal: goal(raw?.quranGoal, 10), zikirGoal: goal(raw?.zikirGoal, 100) };
}

let state = normalizeProgress(null);
let loaded = false;
let loading: Promise<void> | null = null;
let pending: ((s: ProgressState) => ProgressState)[] = [];
let saveTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function load(): Promise<void> {
  loading ??= readJSON<Partial<ProgressState>>(KEYS.progress).then((raw) => {
    state = pending.reduce((s, fn) => fn(s), normalizeProgress(raw));
    loaded = true;
    if (pending.length) save();
    pending = [];
    emit();
  });
  return loading;
}

function save() {
  // Zikirmatikte her dokunuşta diske yazma
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void writeJSON(KEYS.progress, state), 400);
}

function change(fn: (s: ProgressState) => ProgressState) {
  if (!loaded) {
    pending.push(fn);
    void load();
    return;
  }
  state = fn(state);
  save();
  emit();
}

const patchDay = (date: string, fn: (d: DayProgress) => DayProgress) => (s: ProgressState) => ({ ...s, days: { ...s.days, [date]: fn(s.days[date] ?? EMPTY) } });

export function addZikir(n = 1, date = ymd(new Date())) {
  change(patchDay(date, (d) => ({ ...d, zikir: d.zikir + n })));
}

/** Ayetleri okundu / okunmadı işaretler. */
export function setAyahsRead(keys: string[], read: boolean, date = ymd(new Date())) {
  change(patchDay(date, (d) => ({ ...d, ayahs: read ? [...new Set([...d.ayahs, ...keys])] : d.ayahs.filter((k) => !keys.includes(k)) })));
}

export function setGoals(patch: Partial<Pick<ProgressState, 'quranGoal' | 'zikirGoal'>>) {
  change((s) => ({ ...s, ...patch }));
}

export function progressOf(s: ProgressState, date: string): DayProgress {
  return s.days[date] ?? EMPTY;
}

export function useProgress(): ProgressState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      void load();
      return () => listeners.delete(cb);
    },
    () => state,
  );
}

const MILESTONES = [3, 7, 14, 30, 40, 100, 200, 365];
/** Serinin bir sonraki basamağı (0 → 3, 5 → 7, 7 → 14 …) */
export function nextMilestone(streak: number): number {
  return MILESTONES.find((m) => m > streak) ?? (Math.floor(streak / 365) + 1) * 365;
}
