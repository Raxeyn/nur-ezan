import { readJSON, writeJSON } from './storage';

export interface RadioStation {
  id: string;
  name: string;
  country: string;
  tags: string;
  url: string;
}

const CACHE_KEY = 'nur.radio.stations';

const FALLBACK_STATIONS: RadioStation[] = [
  {
    id: 'diyanet-radyo',
    name: 'Diyanet Radyo',
    country: 'Türkiye',
    tags: 'din, sohbet, ilahi',
    url: 'https://eustr73.mediatriple.net/videoonlylive/mtkgeuihrlfwlive/u_stream_5c9e2f956d1c6_1/playlist.m3u8',
  },
  {
    id: 'diyanet-kuran',
    name: 'Diyanet Kur’an Radyo',
    country: 'Türkiye',
    tags: 'kuran, tilavet',
    url: 'https://eustr73.mediatriple.net/videoonlylive/mtkgeuihrlfwlive/u_stream_5c9e30789166b_1/playlist.m3u8',
  },
  {
    id: 'makkah-quran',
    name: 'Makkah Live Quran Radio',
    country: 'Suudi Arabistan',
    tags: 'quran, makkah',
    url: 'https://stream.radiojar.com/8s5u5tpdtwzuv',
  },
];

interface RbStation {
  stationuuid: string;
  name: string;
  country: string;
  tags: string;
  url_resolved: string;
  lastcheckok: number;
}

/**
 * En aktif açık radyo dizini API'si (Radio Browser) üzerinden
 * çalışan Dini / Kur'an / İslami radyo yayınlarını çeker.
 */
export async function fetchIslamicRadios(): Promise<RadioStation[]> {
  try {
    const res = await fetch(
      'https://de1.api.radio-browser.info/json/stations/search?tag=quran&hidebroken=true&order=clickcount&reverse=true&limit=20',
      { headers: { 'User-Agent': 'NUR-EzanApp/1.0' } },
    );
    if (!res.ok) throw new Error('Radio API error');
    const raw = (await res.json()) as RbStation[];
    const valid = raw
      .filter((s) => s.lastcheckok === 1 && s.url_resolved && s.url_resolved.startsWith('http'))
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
