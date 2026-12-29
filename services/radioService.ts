import { fetchJson, logWarn } from './http';
import { KEYS, readJSON, writeJSON } from './storage';

export interface RadioStation {
  id: string;
  name: string;
  country: string;
  tags: string;
  url: string;
}

/** Türkiye'den ve İslam dünyasından doğrulanmış HTTPS MP3/AAC canlı yayınlar */
const FALLBACK_STATIONS: RadioStation[] = [
  {
    id: 'mekke-fm-tr',
    name: 'Mekke FM',
    country: 'Türkiye',
    tags: 'islam, kuran, sohbet',
    url: 'https://radyodinle.cansuyufm.com/17175/stream',
  },
  {
    id: 'radyo-ilahi-tr',
    name: 'Radyo İlahi',
    country: 'Türkiye',
    tags: 'ilahi, tasavvuf, tr',
    url: 'https://anadolu.liderhost.com.tr:10994/;',
  },
  {
    id: 'mealfm-tr',
    name: 'Meal FM',
    country: 'Türkiye',
    tags: 'kuran, meal, tr',
    url: 'https://eu4.fastcast4u.com/proxy/ilahifm/stream',
  },
  {
    id: 'ihya-fm-tr',
    name: 'İhya FM',
    country: 'Türkiye',
    tags: 'sohbet, ilahi, tr',
    url: 'https://radyo.yayin.com.tr:2727/stream',
  },
  {
    id: 'bayram-fm-tr',
    name: 'Bayram FM',
    country: 'Türkiye',
    tags: 'islam, sohbet, tr',
    url: 'https://sslyayin.netyayin.net/3442/stream/;stream.mp3',
  },
  {
    id: 'bizim-radyo-tr',
    name: 'Bizim Radyo',
    country: 'Türkiye',
    tags: 'ilahi, dini, tr',
    url: 'https://yayin.bizimradyo.com/listen/bizim_radyo/radio.mp3',
  },
  {
    id: 'makkah-quran',
    name: 'Mekke Canlı Kur’an',
    country: 'Suudi Arabistan',
    tags: 'quran, makkah, mp3',
    url: 'https://stream.radiojar.com/8s5u5tpdtwzuv',
  },
  {
    id: 'quran-fm-cairo',
    name: 'Kahire Kur’an Radyosu',
    country: 'Mısır',
    tags: 'quran, tilavet, mp3',
    url: 'https://stream.radiojar.com/4wqre23fytzuv',
  },
];

interface RbStation {
  stationuuid: string;
  name: string;
  country: string;
  tags: string;
  codec: string;
  url_resolved: string;
  lastcheckok: number;
}

function filterValid(raw: RbStation[]): RadioStation[] {
  return raw
    .filter(
      (s) =>
        s.lastcheckok === 1 &&
        s.url_resolved &&
        s.url_resolved.startsWith('https://') &&
        !s.url_resolved.includes('.m3u8') &&
        (s.codec?.toUpperCase() === 'MP3' || s.codec?.toUpperCase() === 'AAC' || s.codec?.toUpperCase() === 'AAC+'),
    )
    .map((s) => ({
      id: s.stationuuid,
      name: s.name.trim(),
      country: s.country || 'Uluslararası',
      tags: s.tags || 'kuran, dini',
      url: s.url_resolved,
    }));
}

export type RadioKind = 'kuran' | 'ilahi' | 'sohbet';
export const RADIO_KINDS: Record<RadioKind, string> = { kuran: 'Kur’an', ilahi: 'İlahi', sohbet: 'Sohbet' };

/** Ham etiketlerden ("quran, makkah, mp3") kullanıcıya gösterilecek tür */
export function radioKind(st: RadioStation): RadioKind {
  const t = `${st.name} ${st.tags}`.toLocaleLowerCase('tr-TR');
  if (/quran|kuran|kur.an|coran|tilavet|قرآن|قران/.test(t)) return 'kuran';
  return /ilahi|nasheed|tasavvuf/.test(t) ? 'ilahi' : 'sohbet';
}

const API = 'https://de1.api.radio-browser.info/json/stations/search';
const HEADERS = { 'User-Agent': 'Taha-EzanApp/1.0' };

/** Yerleşik kanallara Radio Browser'daki çalışan HTTPS kanalları ekler. Liste alınamazsa son kayda, o da yoksa yerleşiklere düşer. */
export async function fetchIslamicRadios(): Promise<RadioStation[]> {
  const results = await Promise.allSettled([
    fetchJson<RbStation[]>(`${API}?countrycode=TR&tag=islam&hidebroken=true&limit=15`, { headers: HEADERS, timeoutMs: 10000 }),
    fetchJson<RbStation[]>(`${API}?tag=quran&hidebroken=true&order=clickcount&reverse=true&limit=15`, { headers: HEADERS, timeoutMs: 10000 }),
  ]);
  const online = results.flatMap((r) => {
    if (r.status === 'fulfilled') return filterValid(r.value);
    logWarn('radyo', r.reason);
    return [];
  });
  if (online.length === 0) {
    const cached = await readJSON<RadioStation[]>(KEYS.radio);
    return cached && cached.length > 0 ? mergeStations(FALLBACK_STATIONS, cached) : FALLBACK_STATIONS;
  }
  const merged = mergeStations(FALLBACK_STATIONS, online);
  await writeJSON(KEYS.radio, merged);
  return merged;
}

/** Aynı yayın adresini bir kez tutar; öndeki liste önceliklidir. */
export function mergeStations(...lists: RadioStation[][]): RadioStation[] {
  const byUrl = new Map<string, RadioStation>();
  for (const st of lists.flat()) if (!byUrl.has(st.url)) byUrl.set(st.url, st);
  return [...byUrl.values()];
}
