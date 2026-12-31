import { withOfficialDays } from '@/data/diniGunler';
import { fetchJson, logWarn } from './http';
import { KEYS, readJSON, writeJSON } from './storage';

export interface ReligiousEvent {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  kind: 'kandil' | 'bayram' | 'ramazan' | 'diger';
}

interface EventsCache {
  fetchedAt: number;
  hijriYear: number;
  events: ReligiousEvent[];
}

/** Hicri gün → olay. nightBefore: kandiller bir önceki günün akşamı idrak edilir. */
const DEFS: { id: string; name: string; m: number; d: number; kind: ReligiousEvent['kind']; nightBefore?: boolean }[] = [
  { id: 'hicri', name: 'Hicrî Yılbaşı', m: 1, d: 1, kind: 'diger' },
  { id: 'asure', name: 'Aşure Günü', m: 1, d: 10, kind: 'diger' },
  { id: 'mevlid', name: 'Mevlid Kandili', m: 3, d: 12, kind: 'kandil', nightBefore: true },
  { id: 'mirac', name: 'Miraç Kandili', m: 7, d: 27, kind: 'kandil', nightBefore: true },
  { id: 'berat', name: 'Berat Kandili', m: 8, d: 15, kind: 'kandil', nightBefore: true },
  { id: 'ramazan', name: 'Ramazan Başlangıcı', m: 9, d: 1, kind: 'ramazan' },
  { id: 'kadir', name: 'Kadir Gecesi', m: 9, d: 27, kind: 'kandil', nightBefore: true },
  { id: 'ramazan-bayrami', name: 'Ramazan Bayramı', m: 10, d: 1, kind: 'bayram' },
  { id: 'kurban-arefe', name: 'Kurban Bayramı Arefesi', m: 12, d: 9, kind: 'diger' },
  { id: 'kurban-bayrami', name: 'Kurban Bayramı', m: 12, d: 10, kind: 'bayram' },
];

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

async function hToG(d: number, m: number, y: number): Promise<Date | null> {
  try {
    const json = await fetchJson<{ data: { gregorian: { date: string } } }>(`https://api.aladhan.com/v1/hToG/${pad(d)}-${pad(m)}-${y}`);
    const [dd, mm, yyyy] = json.data.gregorian.date.split('-').map(Number);
    return new Date(yyyy, mm - 1, dd);
  } catch (e) {
    logWarn('takvim', e);
    return null;
  }
}

async function buildYear(y: number): Promise<ReligiousEvent[]> {
  const results = await Promise.all(
    DEFS.map(async (def) => {
      const g = await hToG(def.d, def.m, y);
      if (!g) return null;
      if (def.nightBefore) g.setDate(g.getDate() - 1);
      return { id: `${def.id}-${y}`, name: def.name, date: iso(g), kind: def.kind } satisfies ReligiousEvent;
    }),
  );
  // Regaib: Recep ayının ilk cuma gecesi (perşembe akşamı)
  const recep1 = await hToG(1, 7, y);
  if (recep1) {
    const friday = new Date(recep1);
    while (friday.getDay() !== 5) friday.setDate(friday.getDate() + 1);
    friday.setDate(friday.getDate() - 1);
    results.push({ id: `regaib-${y}`, name: 'Regaib Kandili', date: iso(friday), kind: 'kandil' });
  }
  return results.filter((e): e is ReligiousEvent => e !== null);
}

/** Yaklaşan dini günler (önbellekli, 30 günde bir yenilenir). */
export async function getUpcomingEvents(currentHijriYear: number | undefined): Promise<ReligiousEvent[]> {
  const today = iso(new Date());
  return withOfficialDays(await computedEvents(currentHijriYear, today)).filter((e) => e.date >= today);
}

async function computedEvents(currentHijriYear: number | undefined, today: string): Promise<ReligiousEvent[]> {
  const cache = await readJSON<EventsCache>(KEYS.events);
  const fresh = cache && Date.now() - cache.fetchedAt < 30 * 86400000 && (!currentHijriYear || cache.hijriYear === currentHijriYear);
  if (cache && fresh) return cache.events.filter((e) => e.date >= today);
  if (!currentHijriYear) return cache?.events.filter((e) => e.date >= today) ?? [];
  const [a, b] = await Promise.all([buildYear(currentHijriYear), buildYear(currentHijriYear + 1)]);
  const events = [...a, ...b].sort((x, y) => x.date.localeCompare(y.date));
  // Bağlantı yarıda koptuysa eksik takvim 30 gün boyunca saklanmasın
  const complete = events.length === 2 * (DEFS.length + 1);
  if (complete) await writeJSON(KEYS.events, { fetchedAt: Date.now(), hijriYear: currentHijriYear, events } satisfies EventsCache);
  return (events.length ? events : cache?.events ?? []).filter((e) => e.date >= today);
}

/** İnternete çıkmadan, telefondaki takvimden yaklaşan günler (widget verisi için). */
export async function cachedEvents(): Promise<ReligiousEvent[]> {
  const today = iso(new Date());
  const cache = await readJSON<EventsCache>(KEYS.events);
  return withOfficialDays(cache?.events ?? [])
    .filter((e) => e.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function daysUntil(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const target = new Date(y, m - 1, d).getTime();
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((target - today) / 86400000);
}
