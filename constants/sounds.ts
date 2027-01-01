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
    channelId: 'ezan-istanbul-v3',
    source: require('../assets/audio/ezan/istanbul.mp3') as AudioSource,
  },
  {
    id: 'mekke',
    label: 'Mekke',
    description: 'Mescid-i Haram üslubu (gerçek müezzin kaydı)',
    mp3Path: 'assets/audio/ezan/mekke.mp3',
    file: 'mekke.mp3',
    channelId: 'ezan-mekke-v3',
    source: require('../assets/audio/ezan/mekke.mp3') as AudioSource,
  },
  {
    id: 'medine',
    label: 'Medine',
    description: 'Mescid-i Nebevî üslubu (gerçek müezzin kaydı)',
    mp3Path: 'assets/audio/ezan/medine.mp3',
    file: 'medine.mp3',
    channelId: 'ezan-medine-v3',
    source: require('../assets/audio/ezan/medine.mp3') as AudioSource,
  },
  {
    id: 'sabah',
    label: 'Sabah Ezanı (Essalâtü Hayrun)',
    description: 'Fecr / Sabah namazına özel “Essalâtü hayrun mine’n-nevm”',
    mp3Path: 'assets/audio/ezan/sabah.mp3',
    file: 'sabah.mp3',
    channelId: 'ezan-sabah-v3',
    source: require('../assets/audio/ezan/sabah.mp3') as AudioSource,
  },
  {
    id: 'kudus',
    label: 'Kudüs (Mescid-i Aksâ)',
    description: 'Mescid-i Aksâ üslubu (gerçek müezzin kaydı)',
    mp3Path: 'assets/audio/ezan/kudus.mp3',
    file: 'kudus.mp3',
    channelId: 'ezan-kudus-v3',
    source: require('../assets/audio/ezan/kudus.mp3') as AudioSource,
  },
  {
    id: 'misir',
    label: 'Kahire (Mısır)',
    description: 'Klasik Mısır makamı (gerçek müezzin kaydı)',
    mp3Path: 'assets/audio/ezan/misir.mp3',
    file: 'misir.mp3',
    channelId: 'ezan-misir-v3',
    source: require('../assets/audio/ezan/misir.mp3') as AudioSource,
  },
];

/**
 * Eski ezan kanalları (v2: bildirim ses akışında çalıyordu; telefon titreşimdeyken / bildirim sesi kısıkken
 * ezan duyulmuyordu). v3 kanalları alarm ses akışını kullanır. Eskiler ensureChannels'ta silinir.
 */
export const LEGACY_ADHAN_CHANNEL_IDS: string[] = ADHAN_SOUNDS.flatMap((s) => {
  const old = s.channelId.replace(/-v3$/, '-v2');
  return [old, `${old}-nv`];
});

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

export type UnifiedSoundId = AdhanSoundId | AlertSoundId;

export type AlertSoundId =
  | 'sistem'
  | 'melodi_1'
  | 'melodi_2'
  | 'melodi_3'
  | 'uyandirma_1'
  | 'uyandirma_3'
  | 'siren'
  | 'kisa_ezan_1'
  | 'kisa_ezan_2'
  | 'kisa_ezan_3'
  | 'kus_sesi'
  | 'ding_dong'
  | 'davul'
  | 'masa_saati';

export interface AlertSound {
  id: Exclude<AlertSoundId, 'sistem'>;
  label: string;
  mp3Path: string;
  file: string;
  channelId: string;
  source: AudioSource;
}

export const ALERT_SOUNDS: AlertSound[] = [
  { id: 'melodi_1', label: 'Melodi 1', mp3Path: 'assets/audio/uyari/melodi_1.mp3', file: 'melodi_1.mp3', channelId: 'uyari-melodi_1-v2', source: require('../assets/audio/uyari/melodi_1.mp3') as AudioSource },
  { id: 'melodi_2', label: 'Melodi 2', mp3Path: 'assets/audio/uyari/melodi_2.mp3', file: 'melodi_2.mp3', channelId: 'uyari-melodi_2-v2', source: require('../assets/audio/uyari/melodi_2.mp3') as AudioSource },
  { id: 'melodi_3', label: 'Melodi 3', mp3Path: 'assets/audio/uyari/melodi_3.mp3', file: 'melodi_3.mp3', channelId: 'uyari-melodi_3-v2', source: require('../assets/audio/uyari/melodi_3.mp3') as AudioSource },
  { id: 'uyandirma_1', label: 'Uyandırma Sesi 1', mp3Path: 'assets/audio/uyari/uyandirma_1.mp3', file: 'uyandirma_1.mp3', channelId: 'uyari-uyandirma_1-v2', source: require('../assets/audio/uyari/uyandirma_1.mp3') as AudioSource },
  { id: 'uyandirma_3', label: 'Uyandırma Sesi 3', mp3Path: 'assets/audio/uyari/uyandirma_3.mp3', file: 'uyandirma_3.mp3', channelId: 'uyari-uyandirma_3-v2', source: require('../assets/audio/uyari/uyandirma_3.mp3') as AudioSource },
  { id: 'siren', label: 'Yüksek Siren', mp3Path: 'assets/audio/uyari/siren.mp3', file: 'siren.mp3', channelId: 'uyari-siren-v2', source: require('../assets/audio/uyari/siren.mp3') as AudioSource },
  { id: 'kisa_ezan_1', label: 'Kısa Ezan 1', mp3Path: 'assets/audio/uyari/kisa_ezan_1.mp3', file: 'kisa_ezan_1.mp3', channelId: 'uyari-kisa_ezan_1-v2', source: require('../assets/audio/uyari/kisa_ezan_1.mp3') as AudioSource },
  { id: 'kisa_ezan_2', label: 'Kısa Ezan 2', mp3Path: 'assets/audio/uyari/kisa_ezan_2.mp3', file: 'kisa_ezan_2.mp3', channelId: 'uyari-kisa_ezan_2-v2', source: require('../assets/audio/uyari/kisa_ezan_2.mp3') as AudioSource },
  { id: 'kisa_ezan_3', label: 'Kısa Ezan 3', mp3Path: 'assets/audio/uyari/kisa_ezan_3.mp3', file: 'kisa_ezan_3.mp3', channelId: 'uyari-kisa_ezan_3-v2', source: require('../assets/audio/uyari/kisa_ezan_3.mp3') as AudioSource },
  { id: 'kus_sesi', label: 'Kuş Sesi', mp3Path: 'assets/audio/uyari/kus_sesi.mp3', file: 'kus_sesi.mp3', channelId: 'uyari-kus_sesi-v2', source: require('../assets/audio/uyari/kus_sesi.mp3') as AudioSource },
  { id: 'ding_dong', label: 'Ding Dong', mp3Path: 'assets/audio/uyari/ding_dong.mp3', file: 'ding_dong.mp3', channelId: 'uyari-ding_dong-v2', source: require('../assets/audio/uyari/ding_dong.mp3') as AudioSource },
  { id: 'davul', label: 'Ramazan Davulu', mp3Path: 'assets/audio/uyari/davul.mp3', file: 'davul.mp3', channelId: 'uyari-davul-v2', source: require('../assets/audio/uyari/davul.mp3') as AudioSource },
  { id: 'masa_saati', label: 'Masa Saati', mp3Path: 'assets/audio/uyari/masa_saati.mp3', file: 'masa_saati.mp3', channelId: 'uyari-masa_saati-v2', source: require('../assets/audio/uyari/masa_saati.mp3') as AudioSource },
];

/** Bildirim ses akışında çalan eski uyarı kanalları: telefon titreşimdeyken duyulmuyordu. Yenileri alarm akışındadır. */
export const LEGACY_ALERT_CHANNEL_IDS: string[] = ALERT_SOUNDS.flatMap((s) => {
  const old = s.channelId.replace(/-v2$/, '-v1');
  return [old, `${old}-nv`];
});

export function getAlertSound(id: AlertSoundId): AlertSound | null {
  if (id === 'sistem') return null;
  return ALERT_SOUNDS.find((s) => s.id === id) ?? null;
}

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
