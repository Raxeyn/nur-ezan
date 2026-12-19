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
  ayahs: AyahItem[];
}

export const POPULAR_SURAHS: SurahMeta[] = [
  { number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', englishName: 'Al-Faatiha', turkishName: 'Fâtiha', numberOfAyahs: 7 },
  { number: 36, name: 'سُورَةُ يسٓ', englishName: 'Yaseen', turkishName: 'Yâsîn', numberOfAyahs: 83 },
  { number: 55, name: 'سُورَةُ ٱلرَّحْمَٰن', englishName: 'Ar-Rahmaan', turkishName: 'Rahmân', numberOfAyahs: 78 },
  { number: 67, name: 'سُورَةُ ٱلْمُلْكِ', englishName: 'Al-Mulk', turkishName: 'Mülk', numberOfAyahs: 30 },
  { number: 108, name: 'سُورَةُ ٱلْكَوْثَرِ', englishName: 'Al-Kawthar', turkishName: 'Kevser', numberOfAyahs: 3 },
  { number: 112, name: 'سُورَةُ ٱلْإِخْلَاصِ', englishName: 'Al-Ikhlaas', turkishName: 'İhlâs', numberOfAyahs: 4 },
  { number: 113, name: 'سُورَةُ ٱلْفَلَقِ', englishName: 'Al-Falaq', turkishName: 'Felak', numberOfAyahs: 5 },
  { number: 114, name: 'سُورَةُ ٱلنَّاسِ', englishName: 'An-Naas', turkishName: 'Nâs', numberOfAyahs: 6 },
];

interface AlQuranEditionResponse {
  code: number;
  data: [
    { number: number; name: string; englishName: string; numberOfAyahs: number; ayahs: { numberInSurah: number; text: string }[] },
    { ayahs: { text: string }[] },
    { ayahs: { audio: string }[] },
  ];
}

export async function fetchSurah(surahNumber: number): Promise<SurahDetail> {
  const cacheKey = `nur.quran.surah.${surahNumber}`;
  const cached = await readJSON<SurahDetail>(cacheKey);
  if (cached && cached.ayahs.length > 0) return cached;

  const url = `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,tr.diyanet,ar.alafasy`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Sure yüklenemedi');
  const json = (await res.json()) as AlQuranEditionResponse;
  if (json.code !== 200 || !json.data || json.data.length < 3) throw new Error('Geçersiz Kur’an API yanıtı');

  const [ar, tr, audio] = json.data;
  const known = POPULAR_SURAHS.find((s) => s.number === surahNumber);
  const detail: SurahDetail = {
    meta: {
      number: ar.number,
      name: ar.name,
      englishName: ar.englishName,
      turkishName: known?.turkishName ?? ar.englishName,
      numberOfAyahs: ar.numberOfAyahs,
    },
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
