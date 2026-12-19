import type { PrayerKey } from '@/constants/prayers';
import type { AdhanSoundId } from '@/constants/sounds';
import type { AppThemeId } from '@/constants/theme';
import type { Hoca } from '@/data/namaz';
import type { UserLocation } from './locationService';

export interface Settings {
  appName: string;
  appTheme: AppThemeId;
  liteMode: boolean;
  adhanEnabled: boolean;
  /** "Ezana 5 Dk Kala" ön uyarısı */
  preAlert5: boolean;
  /** Bildirimlerde ayet ve hadis göster */
  showHadithInNotifications: boolean;
  /** Bildirim çubuğunda sabit vakit kartı */
  stickyBarEnabled: boolean;
  /** İlk açılış / hoş geldiniz ekranı tamamlandı mı */
  onboardingDone: boolean;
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
  appTheme: 'vakit',
  liteMode: false,
  adhanEnabled: true,
  preAlert5: false,
  showHadithInNotifications: true,
  stickyBarEnabled: true,
  onboardingDone: false,
  adhanSound: 'istanbul',
  prayerToggles: { imsak: true, ogle: true, ikindi: true, aksam: true, yatsi: true },
  hoca: 'erkek',
  voiceGuide: true,
  haptics: true,
  autoUpdateCheck: true,
  microGoalDone: [],
};
