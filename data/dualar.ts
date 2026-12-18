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

/**
 * Gerçek MP3 dosyaları assets/audio/dualar/ klasörüne eklendiğinde
 * buraya require('../assets/audio/dualar/<id>.mp3') şeklinde bağlanır.
 * Eklenmediğinde null kalır ve oynatıcı "Ses dosyası bekleniyor" uyarısı gösterir.
 */
const DUA_AUDIO_SOURCES: Record<string, AudioSource | null> = {};

export const DUALAR: Dua[] = (quranDuas as Omit<Dua, 'audioSource'>[]).map((d) => ({
  ...d,
  audioSource: DUA_AUDIO_SOURCES[d.id] ?? null,
}));
