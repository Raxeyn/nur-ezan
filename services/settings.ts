import type { PrayerKey } from '@/constants/prayers';
import { ADHAN_SOUNDS, type AdhanSoundId } from '@/constants/sounds';
import { THEME_OPTIONS, type AppThemeId } from '@/constants/theme';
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

/**
 * Depodan okunan (eski sürümden kalma, eksik ya da bozuk olabilen) ayarları güvenli bir Settings'e çevirir.
 * Böylece geçersiz bir değer (ör. kaldırılmış tema veya ezan sesi) uygulamayı çökertmez.
 */
export function normalizeSettings(saved?: Partial<Settings> | null): Settings {
  const s = (saved && typeof saved === 'object' ? saved : {}) as Partial<Settings>;
  const merged: Settings = {
    ...DEFAULT_SETTINGS,
    ...s,
    prayerToggles: { ...DEFAULT_SETTINGS.prayerToggles, ...(s.prayerToggles ?? {}) },
  };
  const name = typeof merged.appName === 'string' ? merged.appName.trim().slice(0, 24) : '';
  merged.appName = name || DEFAULT_SETTINGS.appName;
  if (merged.hoca !== 'erkek' && merged.hoca !== 'kadin') merged.hoca = DEFAULT_SETTINGS.hoca;
  if (!THEME_OPTIONS.some((t) => t.id === merged.appTheme)) merged.appTheme = DEFAULT_SETTINGS.appTheme;
  if (merged.adhanSound !== 'custom' && !ADHAN_SOUNDS.some((a) => a.id === merged.adhanSound)) merged.adhanSound = DEFAULT_SETTINGS.adhanSound;
  if (merged.adhanSound === 'custom' && !merged.customSound?.uri) merged.adhanSound = DEFAULT_SETTINGS.adhanSound;
  if (!Array.isArray(merged.microGoalDone)) merged.microGoalDone = [];
  return merged;
}
