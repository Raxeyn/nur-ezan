import type { AudioSource } from 'expo-audio';
import quranDuas from './quranDuas.json';

export type DuaKategori = 'sabah' | 'huzur' | 'sifa';

export interface Dua {
  id: string;
  kategori: DuaKategori;
  baslik: string;
  arabic: string;
  okunus: string;
  anlam: string;
  kaynak?: string;
  tekrar?: number;
  audioFile: string;
  audioSource: AudioSource | null;
}

export const DUA_KATEGORILERI: { id: DuaKategori; label: string; icon: string }[] = [
  { id: 'sabah', label: 'Sabah', icon: 'sunny-outline' },
  { id: 'huzur', label: 'Huzur', icon: 'leaf-outline' },
  { id: 'sifa', label: 'Şifa', icon: 'heart-outline' },
];

const DUA_AUDIO_SOURCES: Record<string, AudioSource | null> = {
  'sabah-1': require('../assets/audio/dualar/sabah-1.mp3') as AudioSource,
  'sabah-2': require('../assets/audio/dualar/sabah-2.mp3') as AudioSource,
  'sabah-3': require('../assets/audio/dualar/sabah-3.mp3') as AudioSource,
  'huzur-1': require('../assets/audio/dualar/huzur-1.mp3') as AudioSource,
  'huzur-2': require('../assets/audio/dualar/huzur-2.mp3') as AudioSource,
  'huzur-3': require('../assets/audio/dualar/huzur-3.mp3') as AudioSource,
  'huzur-4': require('../assets/audio/dualar/huzur-4.mp3') as AudioSource,
  'sifa-2': require('../assets/audio/dualar/sifa-2.mp3') as AudioSource,
  'sifa-3': require('../assets/audio/dualar/sifa-3.mp3') as AudioSource,
};

/** Günün duası (ana ekran, Dualar sayfası ve widget aynı duayı gösterir) */
export const duaOfDay = (date = new Date()): Dua => DUALAR[Math.floor(date.getTime() / 86400000) % DUALAR.length];

export const DUALAR: Dua[] = (quranDuas as Omit<Dua, 'audioSource'>[]).map((d) => ({
  ...d,
  audioSource: DUA_AUDIO_SOURCES[d.id] ?? null,
}));
