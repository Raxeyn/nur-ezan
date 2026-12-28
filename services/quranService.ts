import AsyncStorage from '@react-native-async-storage/async-storage';
import { readCacheFile, writeCacheFile } from './fileCache';
import { fetchJson, logWarn } from './http';
import { KEYS, readJSON, writeJSON } from './storage';

const FOLDER = 'kuran';
const OLD_PREFIX = 'nur.quran.surah.v2.';

export interface LastRead {
  surah: number;
  ayah: number;
}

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

interface AlQuranListResponse {
  code: number;
  data: { number: number; name: string; englishName: string; numberOfAyahs: number }[];
}

export async function fetchAllSurahs(): Promise<SurahMeta[]> {
  const key = 'nur.quran.allSurahs.v1';
  const cached = await readJSON<SurahMeta[]>(key);
  if (cached && cached.length === 114) return cached;

  try {
    const json = await fetchJson<AlQuranListResponse>('https://api.alquran.cloud/v1/surah');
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
  } catch (e) {
    logWarn('kuran', e);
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
  const cached = await readCacheFile<SurahDetail>(FOLDER, String(surahNumber));
  if (cached && cached.ayahs?.length > 0) return cached;

  const json = await fetchJson<AlQuranEditionResponse>(`https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,tr.diyanet,ar.alafasy`, { timeoutMs: 30000 });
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
    ayahs: ar.ayahs.map((a, idx) => ({
      numberInSurah: a.numberInSurah,
      arabic: a.text,
      turkish: tr.ayahs[idx]?.text ?? '',
      audioUrl: audio.ayahs[idx]?.audio ?? '',
    })),
  };

  await writeCacheFile(FOLDER, String(surahNumber), detail);
  return detail;
}

export const getLastRead = () => readJSON<LastRead>(KEYS.quranLast);
export const setLastRead = (v: LastRead) => writeJSON(KEYS.quranLast, v);

/** Önceki sürümlerin AsyncStorage'a yazdığı sureleri dosyaya taşır ve ayar veritabanında yer açar (bir kez iş yapar). */
export async function migrateQuranCache(): Promise<void> {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(OLD_PREFIX));
    for (const key of keys) {
      const detail = await readJSON<SurahDetail>(key);
      if (detail?.ayahs?.length) await writeCacheFile(FOLDER, key.slice(OLD_PREFIX.length), detail);
      await AsyncStorage.removeItem(key);
    }
  } catch (e) {
    logWarn('kuran', e);
  }
}
