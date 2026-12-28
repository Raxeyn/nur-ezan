import type { IconName } from '@/components/Icon';

export type PrayerKey = 'imsak' | 'gunes' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi';

export const PRAYER_ORDER: PrayerKey[] = ['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi'];

/** Ezan okunan vakitler (Güneş hariç) */
export const ADHAN_PRAYERS: PrayerKey[] = ['imsak', 'ogle', 'ikindi', 'aksam', 'yatsi'];

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  imsak: 'İmsak',
  gunes: 'Güneş',
  ogle: 'Öğle',
  ikindi: 'İkindi',
  aksam: 'Akşam',
  yatsi: 'Yatsı',
};

export const PRAYER_ICONS: Record<PrayerKey, IconName> = {
  imsak: 'cloudy-night-outline',
  gunes: 'sunrise',
  ogle: 'sunny-outline',
  ikindi: 'cloud-sun',
  aksam: 'sunset',
  yatsi: 'moon-star',
};
