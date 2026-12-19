import { readJSON, writeJSON } from './storage';

export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  turkishName: string;
  numberOfAyahs: number;
}

export interface AyahItem {
  numberInSurah: number;
  arabic: string;
  turkish: string;
  audioUrl: string;
}

export interface SurahDetail {
  meta: SurahMeta;
  fullAudioUrl: string;
  ayahs: AyahItem[];
}

const TURKISH_SURAH_NAMES: Record<number, string> = {
  1: 'Fâtiha', 2: 'Bakara', 3: 'Âl-i İmrân', 4: 'Nisâ', 5: 'Mâide', 6: 'En’âm', 7: 'A’râf', 8: 'Enfâl',
  9: 'Tevbe', 10: 'Yûnus', 11: 'Hûd', 12: 'Yûsuf', 13: 'Ra’d', 14: 'İbrâhîm', 15: 'Hicr', 16: 'Nahl',
  17: 'İsrâ', 18: 'Kehf', 19: 'Meryem', 20: 'Tâhâ', 21: 'Enbiyâ', 22: 'Hac', 23: 'Mü’minûn', 24: 'Nûr',
  25: 'Furkân', 26: 'Şuarâ', 27: 'Neml', 28: 'Kasas', 29: 'Ankebût', 30: 'Rûm', 31: 'Lokmân', 32: 'Secde',
  33: 'Ahzâb', 34: 'Sebe’', 35: 'Fâtır', 36: 'Yâsîn', 37: 'Sâffât', 38: 'Sâd', 39: 'Zümer', 40: 'Mü’min',
  41: 'Fussilet', 42: 'Şûrâ', 43: 'Zuhruf', 44: 'Duhân', 45: 'Câsiye', 46: 'Ahkâf', 47: 'Muhammed', 48: 'Fetih',
  49: 'Hucurât', 50: 'Kâf', 51: 'Zâriyât', 52: 'Tûr', 53: 'Necm', 54: 'Kamer', 55: 'Rahmân', 56: 'Vâkıa',
  57: 'Hadîd', 58: 'Mücâdele', 59: 'Haşr', 60: 'Mümtehine', 61: 'Saf', 62: 'Cum’a', 63: 'Münâfikûn', 64: 'Teğâbün',
  65: 'Talâk', 66: 'Tahrîm', 67: 'Mülk', 68: 'Kalem', 69: 'Hâkka', 70: 'Meâric', 71: 'Nûh', 72: 'Cin',
  73: 'Müzzemmil', 74: 'Müddessir', 75: 'Kıyâmet', 76: 'İnsân', 77: 'Mürselât', 78: 'Nebe’', 79: 'Nâziât', 80: 'Abese',
  81: 'Tekvîr', 82: 'İnfitâr', 83: 'Mutaffifîn', 84: 'İnşikâk', 85: 'Bürûc', 86: 'Târık', 87: 'A’lâ', 88: 'Ğâşiye',
  89: 'Fecr', 90: 'Beled', 91: 'Şems', 92: 'Leyl', 93: 'Duhâ', 94: 'İnşirâh', 95: 'Tîn', 96: 'Alak',
  97: 'Kadir', 98: 'Beyyine', 99: 'Zilzâl', 100: 'Âdiyât', 101: 'Kâria', 102: 'Tekâsür', 103: 'Asr', 104: 'Hümeze',
  105: 'Fîl', 106: 'Kureyş', 107: 'Mâûn', 108: 'Kevser', 109: 'Kâfirûn', 110: 'Nasr', 111: 'Tebbet', 112: 'İhlâs',
  113: 'Felak', 114: 'Nâs',
};

export const POPULAR_SURAHS: SurahMeta[] = [1, 36, 55, 67, 94, 97, 103, 108, 112, 113, 114].map((n) => ({
  number: n,
  name: '',
  englishName: TURKISH_SURAH_NAMES[n],
  turkishName: TURKISH_SURAH_NAMES[n],
  numberOfAyahs: 0,
}));

export function fullSurahAudioUrl(surahNumber: number): string {
  return `https://server8.mp3quran.net/afs/${String(surahNumber).padStart(3, '0')}.mp3`;
}

interface AlQuranListResponse {
  code: number;
  data: { number: number; name: string; englishName: string; numberOfAyahs: number }[];
}

export async function fetchAllSurahs(): Promise<SurahMeta[]> {
  const key = 'nur.quran.allSurahs.v1';
  const cached = await readJSON<SurahMeta[]>(key);
  if (cached && cached.length === 114) return cached;

  try {
    const res = await fetch('https://api.alquran.cloud/v1/surah');
    if (!res.ok) throw new Error('API error');
    const json = (await res.json()) as AlQuranListResponse;
    if (json.code !== 200 || !json.data) throw new Error('Invalid');
    const list: SurahMeta[] = json.data.map((s) => ({
      number: s.number,
      name: s.name,
      englishName: s.englishName,
      turkishName: TURKISH_SURAH_NAMES[s.number] ?? s.englishName,
      numberOfAyahs: s.numberOfAyahs,
    }));
    await writeJSON(key, list);
    return list;
  } catch {
    return Object.entries(TURKISH_SURAH_NAMES).map(([n, tr]) => ({
      number: Number(n),
      name: '',
      englishName: tr,
      turkishName: tr,
      numberOfAyahs: 0,
    }));
  }
}

interface AlQuranEditionResponse {
  code: number;
  data: [
    { number: number; name: string; englishName: string; numberOfAyahs: number; ayahs: { numberInSurah: number; text: string }[] },
    { ayahs: { text: string }[] },
    { ayahs: { audio: string }[] },
  ];
}

export async function fetchSurah(surahNumber: number): Promise<SurahDetail> {
  const cacheKey = `nur.quran.surah.v2.${surahNumber}`;
  const cached = await readJSON<SurahDetail>(cacheKey);
  if (cached && cached.ayahs.length > 0) return cached;

  const url = `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,tr.diyanet,ar.alafasy`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Sure yüklenemedi');
  const json = (await res.json()) as AlQuranEditionResponse;
  if (json.code !== 200 || !json.data || json.data.length < 3) throw new Error('Geçersiz Kur’an API yanıtı');

  const [ar, tr, audio] = json.data;
  const detail: SurahDetail = {
    meta: {
      number: ar.number,
      name: ar.name,
      englishName: ar.englishName,
      turkishName: TURKISH_SURAH_NAMES[ar.number] ?? ar.englishName,
      numberOfAyahs: ar.numberOfAyahs,
    },
    fullAudioUrl: fullSurahAudioUrl(ar.number),
    ayahs: ar.ayahs.map((a, idx) => ({
      numberInSurah: a.numberInSurah,
      arabic: a.text,
      turkish: tr.ayahs[idx]?.text ?? '',
      audioUrl: audio.ayahs[idx]?.audio ?? '',
    })),
  };

  await writeJSON(cacheKey, detail);
  return detail;
}
