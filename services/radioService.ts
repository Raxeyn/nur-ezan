import { readJSON, writeJSON } from './storage';

export interface RadioStation {
  id: string;
  name: string;
  country: string;
  tags: string;
  url: string;
}

const CACHE_KEY = 'nur.radio.stations.v2';

/** Doğrudan MP3 / AAC akışlı güvenilir yedek radyolar (HLS .m3u8 yerine) */
const FALLBACK_STATIONS: RadioStation[] = [
  {
    id: 'makkah-quran',
    name: 'Makkah Live Quran Radio',
    country: 'Suudi Arabistan',
    tags: 'quran, makkah, mp3',
    url: 'https://stream.radiojar.com/8s5u5tpdtwzuv',
  },
  {
    id: 'quran-fm-cairo',
    name: 'Quran Radio (Mısır)',
    country: 'Mısır',
    tags: 'quran, tilavet, mp3',
    url: 'https://stream.radiojar.com/4wqre23fytzuv',
  },
  {
    id: 'radio-islam',
    name: 'İslami Radyo & Kur’an',
    country: 'Uluslararası',
    tags: 'islam, quran, mp3',
    url: 'https://backup.qurango.net/radio/tarateel',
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

/**
 * Radio Browser API üzerinden yalnızca çalışan ve MP3/AAC formatındaki
 * (Android expo-audio ile doğrudan uyumlu) İslami / Kur'an radyolarını çeker.
 */
export async function fetchIslamicRadios(): Promise<RadioStation[]> {
  try {
    const res = await fetch(
      'https://de1.api.radio-browser.info/json/stations/search?tag=quran&hidebroken=true&order=clickcount&reverse=true&limit=30',
      { headers: { 'User-Agent': 'NUR-EzanApp/1.0' } },
    );
    if (!res.ok) throw new Error('Radio API error');
    const raw = (await res.json()) as RbStation[];
    const valid = raw
      .filter(
        (s) =>
          s.lastcheckok === 1 &&
          s.url_resolved &&
          s.url_resolved.startsWith('https://') &&
          !s.url_resolved.includes('.m3u8') &&
          (s.codec?.toUpperCase() === 'MP3' || s.codec?.toUpperCase() === 'AAC' || s.codec?.toUpperCase() === 'AAC+'),
      )
      .slice(0, 20)
      .map((s) => ({
        id: s.stationuuid,
        name: s.name.trim(),
        country: s.country || 'Uluslararası',
        tags: s.tags || 'kuran, dini',
        url: s.url_resolved,
      }));

    const merged = [...FALLBACK_STATIONS, ...valid.filter((v) => !FALLBACK_STATIONS.some((f) => f.name === v.name))];
    await writeJSON(CACHE_KEY, merged);
    return merged;
  } catch {
    const cached = await readJSON<RadioStation[]>(CACHE_KEY);
    return cached && cached.length > 0 ? cached : FALLBACK_STATIONS;
  }
}
