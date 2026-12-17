import type { PrayerKey } from '@/constants/prayers';
import type { AdhanSoundId } from '@/constants/sounds';
import type { Hoca } from '@/data/namaz';
import type { UserLocation } from './locationService';

export interface Settings {
  appName: string;
  liteMode: boolean;
  adhanEnabled: boolean;
  /** "Ezana 5 Dk Kala" ön uyarısı */
  preAlert5: boolean;
  adhanSound: AdhanSoundId;
  customSound?: { uri: string; name: string };
  prayerToggles: Record<Exclude<PrayerKey, 'gunes'>, boolean>;
  hoca: Hoca;
  voiceGuide: boolean;
  haptics: boolean;
  autoUpdateCheck: boolean;
  manualLocation?: UserLocation;
  /** Mikro-hedef kartında tamamlanan gün sayısı */
  microGoalDone: string[];
}

export const DEFAULT_SETTINGS: Settings = {
  appName: 'NÛR',
  liteMode: false,
  adhanEnabled: true,
  preAlert5: false,
  adhanSound: 'istanbul',
  prayerToggles: { imsak: true, ogle: true, ikindi: true, aksam: true, yatsi: true },
  hoca: 'erkek',
  voiceGuide: true,
  haptics: true,
  autoUpdateCheck: true,
  microGoalDone: [],
};
