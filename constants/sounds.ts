import type { AudioSource } from 'expo-audio';

export type AdhanSoundId = 'istanbul' | 'mekke' | 'medine' | 'custom';

export interface AdhanSound {
  id: Exclude<AdhanSoundId, 'custom'>;
  label: string;
  description: string;
  /** res/raw dosya adı (bildirim kanalı sesi) */
  file: string;
  channelId: string;
  source: AudioSource;
}

export const ADHAN_SOUNDS: AdhanSound[] = [
  { id: 'istanbul', label: 'İstanbul Makamı', description: 'Saba makamı, klasik Türk ezanı', file: 'ezan_istanbul.wav', channelId: 'ezan-istanbul', source: require('../assets/sounds/ezan_istanbul.wav') },
  { id: 'mekke', label: 'Mekke', description: 'Mescid-i Haram üslubu', file: 'ezan_mekke.wav', channelId: 'ezan-mekke', source: require('../assets/sounds/ezan_mekke.wav') },
  { id: 'medine', label: 'Medine', description: 'Mescid-i Nebevî üslubu', file: 'ezan_medine.wav', channelId: 'ezan-medine', source: require('../assets/sounds/ezan_medine.wav') },
];

export const PRE_ALERT = { file: 'uyari.wav', channelId: 'on-uyari', source: require('../assets/sounds/uyari.wav') as AudioSource };

export function getSound(id: AdhanSoundId): AdhanSound {
  return ADHAN_SOUNDS.find((s) => s.id === id) ?? ADHAN_SOUNDS[0];
}
