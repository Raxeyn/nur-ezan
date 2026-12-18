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
  /**
   * Gerçek MP3 eklendiğinde:
   * source: require('../assets/audio/ezan/istanbul.mp3')
   * Eklenmediğinde null kalır ve uygulama "Ses dosyası bekleniyor" uyarısı gösterir.
   */
  source: AudioSource | null;
}

export const ADHAN_SOUNDS: AdhanSound[] = [
  {
    id: 'istanbul',
    label: 'İstanbul Makamı',
    description: 'Saba makamı, klasik Türk ezanı (assets/audio/ezan/istanbul.mp3)',
    mp3Path: 'assets/audio/ezan/istanbul.mp3',
    file: 'ezan_istanbul.wav',
    channelId: 'ezan-istanbul',
    source: null,
  },
  {
    id: 'mekke',
    label: 'Mekke',
    description: 'Mescid-i Haram üslubu (assets/audio/ezan/mekke.mp3)',
    mp3Path: 'assets/audio/ezan/mekke.mp3',
    file: 'ezan_mekke.wav',
    channelId: 'ezan-mekke',
    source: null,
  },
  {
    id: 'medine',
    label: 'Medine',
    description: 'Mescid-i Nebevî üslubu (assets/audio/ezan/medine.mp3)',
    mp3Path: 'assets/audio/ezan/medine.mp3',
    file: 'ezan_medine.wav',
    channelId: 'ezan-medine',
    source: null,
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
