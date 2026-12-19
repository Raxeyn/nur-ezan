import type { AudioSource } from 'expo-audio';

export type AdhanSoundId = 'istanbul' | 'mekke' | 'medine' | 'custom';

export interface AdhanSound {
  id: Exclude<AdhanSoundId, 'custom'>;
  label: string;
  description: string;
  /** Gerçek MP3 dosyasının proje içi yolu */
  mp3Path: string;
  /** res/raw bildirim kanalı dosya adı */
  file: string;
  channelId: string;
  source: AudioSource | null;
}

export const ADHAN_SOUNDS: AdhanSound[] = [
  {
    id: 'istanbul',
    label: 'İstanbul Makamı',
    description: 'Saba makamı, klasik Türk ezanı (gerçek müezzin kaydı)',
    mp3Path: 'assets/audio/ezan/istanbul.mp3',
    file: 'istanbul.mp3',
    channelId: 'ezan-istanbul-v2',
    source: require('../assets/audio/ezan/istanbul.mp3') as AudioSource,
  },
  {
    id: 'mekke',
    label: 'Mekke',
    description: 'Mescid-i Haram üslubu (gerçek müezzin kaydı)',
    mp3Path: 'assets/audio/ezan/mekke.mp3',
    file: 'mekke.mp3',
    channelId: 'ezan-mekke-v2',
    source: require('../assets/audio/ezan/mekke.mp3') as AudioSource,
  },
  {
    id: 'medine',
    label: 'Medine',
    description: 'Mescid-i Nebevî üslubu (gerçek müezzin kaydı)',
    mp3Path: 'assets/audio/ezan/medine.mp3',
    file: 'medine.mp3',
    channelId: 'ezan-medine-v2',
    source: require('../assets/audio/ezan/medine.mp3') as AudioSource,
  },
];

export const PRE_ALERT = {
  file: 'uyari.wav',
  channelId: 'on-uyari',
  mp3Path: 'assets/audio/ezan/uyari.mp3',
  source: null as AudioSource | null,
};

export function getSound(id: AdhanSoundId): AdhanSound {
  return ADHAN_SOUNDS.find((s) => s.id === id) ?? ADHAN_SOUNDS[0];
}
