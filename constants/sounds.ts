import type { AudioSource } from 'expo-audio';

export type AdhanSoundId = 'istanbul' | 'mekke' | 'medine' | 'sabah' | 'kudus' | 'misir' | 'custom';

export interface AdhanSound {
  id: Exclude<AdhanSoundId, 'custom'>;
  label: string;
  description: string;
  mp3Path: string;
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
  {
    id: 'sabah',
    label: 'Sabah Ezanı (Essalâtü Hayrun)',
    description: 'Fecr / Sabah namazına özel “Essalâtü hayrun mine’n-nevm”',
    mp3Path: 'assets/audio/ezan/sabah.mp3',
    file: 'sabah.mp3',
    channelId: 'ezan-sabah-v2',
    source: require('../assets/audio/ezan/sabah.mp3') as AudioSource,
  },
  {
    id: 'kudus',
    label: 'Kudüs (Mescid-i Aksâ)',
    description: 'Mescid-i Aksâ üslubu (gerçek müezzin kaydı)',
    mp3Path: 'assets/audio/ezan/kudus.mp3',
    file: 'kudus.mp3',
    channelId: 'ezan-kudus-v2',
    source: require('../assets/audio/ezan/kudus.mp3') as AudioSource,
  },
  {
    id: 'misir',
    label: 'Kahire (Mısır)',
    description: 'Klasik Mısır makamı (gerçek müezzin kaydı)',
    mp3Path: 'assets/audio/ezan/misir.mp3',
    file: 'misir.mp3',
    channelId: 'ezan-misir-v2',
    source: require('../assets/audio/ezan/misir.mp3') as AudioSource,
  },
];

/**
 * "Ezana 5 Dk Kala" uyarısı: sentetik/yapay ses kullanılmaz; sistemin varsayılan bildirim sesi çalar.
 * (Kanal sesi sonradan değiştirilemediği için kimlik, ses değiştiğinde yükseltilir; eskiler ensureChannels'ta silinir.)
 */
export const PRE_ALERT = {
  channelId: 'on-uyari-v2',
  /** Titreşimi kapalı seçenler için aynı sistem sesi, titreşimsiz kanal */
  noVibrateChannelId: 'on-uyari-nv-v1',
  /** Eski sürümlerde yer tutucu .wav ile oluşturulmuş kanallar */
  legacyChannelIds: ['on-uyari'],
};

export function getSound(id: AdhanSoundId): AdhanSound {
  return ADHAN_SOUNDS.find((s) => s.id === id) ?? ADHAN_SOUNDS[0];
}

/** Aynı ezan sesinin titreşimsiz kanal kimliği (Android'de titreşim kanala bağlıdır). */
export function noVibrateChannelId(sound: Pick<AdhanSound, 'channelId'>): string {
  return `${sound.channelId}-nv`;
}

/** Kısa ad ("Sabah Ezanı (Essalâtü Hayrun)" → "Sabah Ezanı") — çip ve listelerde kullanılır. */
export function shortSoundLabel(sound: Pick<AdhanSound, 'label'>): string {
  return sound.label.split(' (')[0];
}
