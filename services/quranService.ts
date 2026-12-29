import AsyncStorage from '@react-native-async-storage/async-storage';
import { AYET_SAYISI, CUZ_BASI, MEKKI, SAYFA_BASI, SURE_AR } from '@/data/kuran/yerler';
import { readCacheFile, writeCacheFile } from './fileCache';
import { fetchJson, logWarn } from './http';
import { bare, foldTr } from './quranText';
import { KEYS, readJSON, writeJSON } from './storage';

const FOLDER = 'kuran';
const MEAL_FOLDER = 'meal';
const OLD_PREFIX = 'nur.quran.surah.v2.';

export interface LastRead {
  surah: number;
  ayah: number;
}
export type AyahRef = LastRead;

export interface SurahMeta {
  number: number;
  /** Arapça adı */
  name: string;
  turkishName: string;
  numberOfAyahs: number;
  meccan: boolean;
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

export const SURAHS: SurahMeta[] = AYET_SAYISI.map((numberOfAyahs, i) => ({
  number: i + 1,
  name: SURE_AR[i],
  turkishName: TURKISH_SURAH_NAMES[i + 1],
  numberOfAyahs,
  meccan: MEKKI.includes(i + 1),
}));

/** Kur'an metni uygulamanın içindedir (Tanzil, Uthmani 1.1; değiştirilmeden). İlk kullanımda belleğe alınır. */
let book: { besmele: string[]; sureler: string[][] } | null = null;
const text = () => (book ??= require('../data/kuran/metin.json') as { besmele: string[]; sureler: string[][] });

export const surahText = (surah: number): string[] => text().sureler[surah - 1];
/** Sure başındaki besmele; Fâtiha'da ilk ayet olduğu, Tevbe'de bulunmadığı için boş döner. */
export const basmalaOf = (surah: number): string | null => text().besmele[surah - 1] || null;
/** Türkçe harflerle okunuş: scripts/okunus.mjs ile yukarıdaki metinden üretilir. */
let reading: string[][] | null = null;
export const surahReading = (surah: number): string[] => (reading ??= require('../data/kuran/okunus.json') as string[][])[surah - 1];
/** Sure başı besmelesinin okunuşu (Fâtiha'nın ilk ayetiyle aynı) */
export const basmalaReading = () => surahReading(1)[0];
export const ayahText = (r: AyahRef): string => surahText(r.surah)[r.ayah - 1];

// —— Yerler: sıra numarası (1–6236), sayfa (1–604), cüz (1–30) ——
const START: number[] = [];
AYET_SAYISI.reduce((sum, n) => (START.push(sum + 1), sum + n), 0);
export const PAGE_COUNT = SAYFA_BASI.length;
export const AYAH_COUNT = 6236;

const lastAtOrBefore = (starts: number[], id: number) => {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= id) lo = mid;
    else hi = mid - 1;
  }
  return lo;
};

export const ayahId = (r: AyahRef) => START[r.surah - 1] + r.ayah - 1;
export const refOf = (id: number): AyahRef => {
  const i = lastAtOrBefore(START, id);
  return { surah: i + 1, ayah: id - START[i] + 1 };
};
export const pageOf = (r: AyahRef) => lastAtOrBefore(SAYFA_BASI, ayahId(r)) + 1;
export const juzOf = (r: AyahRef) => lastAtOrBefore(CUZ_BASI, ayahId(r)) + 1;
export const juzStart = (juz: number) => refOf(CUZ_BASI[juz - 1]);
export const pageStart = (page: number) => refOf(SAYFA_BASI[page - 1]);

/** Sayfadaki ayetler, sureye göre gruplu. */
export function pageGroups(page: number): { surah: number; ayahs: number[] }[] {
  const end = page < PAGE_COUNT ? SAYFA_BASI[page] : AYAH_COUNT + 1;
  const groups: { surah: number; ayahs: number[] }[] = [];
  for (let id = SAYFA_BASI[page - 1]; id < end; id++) {
    const r = refOf(id);
    const g = groups.at(-1);
    if (g?.surah === r.surah) g.ayahs.push(r.ayah);
    else groups.push({ surah: r.surah, ayahs: [r.ayah] });
  }
  return groups;
}

export const RECITER = 'Mişari Râşid el-Afâsî';
/** Ayet ayet tilavet (Islamic Network) */
export const ayahAudio = (r: AyahRef) => `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${ayahId(r)}.mp3`;

interface OldSurah {
  ayahs?: { turkish?: string }[];
}

/** Surenin meali: açılan sure telefonda saklanır, sonra internetsiz de okunur. */
export function fetchMeal(surah: number): Promise<string[]> {
  let p = pendingMeal.get(surah);
  if (!p) {
    p = loadMeal(surah).finally(() => pendingMeal.delete(surah));
    pendingMeal.set(surah, p);
  }
  return p;
}
/** Aynı sureyi birden çok kart isterse tek indirme yapılır */
const pendingMeal = new Map<number, Promise<string[]>>();

async function loadMeal(surah: number): Promise<string[]> {
  const saved = await savedMeal(surah);
  if (saved) return saved;
  const json = await fetchJson<{ code: number; data: { ayahs: { text: string }[] } }>(`https://api.alquran.cloud/v1/surah/${surah}/tr.diyanet`, { timeoutMs: 30000 });
  const list = json.data?.ayahs?.map((a) => a.text) ?? [];
  if (list.length !== AYET_SAYISI[surah - 1]) throw new Error('Geçersiz meal yanıtı');
  await writeCacheFile(MEAL_FOLDER, String(surah), list);
  return list;
}

/** Yalnızca telefondaki meal; önceki sürümlerin sakladığı sureler de kullanılır. */
export async function savedMeal(surah: number): Promise<string[] | null> {
  const n = AYET_SAYISI[surah - 1];
  const list = await readCacheFile<string[]>(MEAL_FOLDER, String(surah));
  if (list?.length === n) return list;
  const old = (await readCacheFile<OldSurah>(FOLDER, String(surah)))?.ayahs?.map((a) => a.turkish ?? '');
  return old?.length === n && old.every(Boolean) ? old : null;
}

export interface QuranHit extends AyahRef {
  /** Mealde bulunduysa meal cümlesi */
  meal?: string;
}

/** "2:255", "2 255", "bakara 255" → ayet; bulunamazsa null */
export function parseRef(query: string): AyahRef | null {
  const m = foldTr(query.trim()).match(/^(.+?)[\s:./]+(\d{1,3})$/);
  if (!m) return null;
  const key = m[1].replace(/\s/g, '');
  const s = /^\d+$/.test(key) ? SURAHS[Number(key) - 1] : SURAHS.find((x) => foldTr(x.turkishName).replace(/\s/g, '') === key);
  const ayah = Number(m[2]);
  return s && ayah >= 1 && ayah <= s.numberOfAyahs ? { surah: s.number, ayah } : null;
}

const MAX_HITS = 80;
/** Arapça yazılırsa Kur'an'ın tamamında, Türkçe yazılırsa telefondaki meallerde arar. */
export async function searchQuran(query: string): Promise<QuranHit[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const hits: QuranHit[] = [];
  if (/[\u0621-\u064A]/.test(q)) {
    const key = bare(q);
    for (const s of SURAHS) {
      surahText(s.number).forEach((t, i) => {
        if (hits.length < MAX_HITS && (bare(t).includes(key) || bare(t, true).includes(key))) hits.push({ surah: s.number, ayah: i + 1 });
      });
      if (hits.length >= MAX_HITS) break;
    }
    return hits;
  }
  const key = foldTr(q);
  if (key.length < 3) return [];
  for (const s of SURAHS) {
    (await savedMeal(s.number))?.forEach((t, i) => {
      if (hits.length < MAX_HITS && foldTr(t).includes(key)) hits.push({ surah: s.number, ayah: i + 1, meal: t });
    });
    if (hits.length >= MAX_HITS) break;
  }
  return hits;
}

export const getLastRead = () => readJSON<LastRead>(KEYS.quranLast);
export const setLastRead = (v: LastRead) => writeJSON(KEYS.quranLast, v);

export interface MushafState {
  page: number;
  fontSize: number;
  /** true: açık renk kâğıt, false: tema rengi */
  paper: boolean;
}
export const DEFAULT_MUSHAF: MushafState = { page: 1, fontSize: 25, paper: true };
export const getMushaf = async (): Promise<MushafState> => {
  const m = { ...DEFAULT_MUSHAF, ...(await readJSON<Partial<MushafState>>(KEYS.mushaf)) };
  return { page: Math.min(PAGE_COUNT, Math.max(1, m.page || 1)), fontSize: Math.min(38, Math.max(19, m.fontSize || 25)), paper: m.paper !== false };
};
export const setMushaf = (v: MushafState) => writeJSON(KEYS.mushaf, v);

/** Önceki sürümlerin AsyncStorage'a yazdığı sureleri dosyaya taşır ve ayar veritabanında yer açar (bir kez iş yapar). */
export async function migrateQuranCache(): Promise<void> {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(OLD_PREFIX));
    for (const key of keys) {
      const detail = await readJSON<OldSurah>(key);
      if (detail?.ayahs?.length) await writeCacheFile(FOLDER, key.slice(OLD_PREFIX.length), detail);
      await AsyncStorage.removeItem(key);
    }
  } catch (e) {
    logWarn('kuran', e);
  }
}
