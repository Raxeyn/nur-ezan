import { requireOptionalNativeModule } from 'expo';

interface NurWidgetNative {
  refresh(): number;
  showPrayerNotification(payload: string): boolean;
  hidePrayerNotification(): boolean;
}

// Yalnızca Android'de ve modülü içeren bir derlemede vardır (Expo Go / iOS / web'de null).
const native = requireOptionalNativeModule<NurWidgetNative>('NurWidget');

export const isWidgetModuleAvailable = native != null;

/** Ana ekrandaki tüm NÛR widget'larını yeniden çizer. Yerleştirilmiş widget sayısını döndürür. */
export function refreshWidgets(): number {
  try {
    return native?.refresh() ?? 0;
  } catch {
    return 0;
  }
}

export function showPrayerNotification(prayer: string, time: string, remainingMs: number, location: string, hijri: string, timesCsv: string, nextIndex: number, progress: number, accent: string): boolean {
  try {
    return native?.showPrayerNotification(JSON.stringify({ prayer, time, remainingMs, location, hijri, times: timesCsv, nextIndex, progress, accent })) ?? false;
  } catch { return false; }
}

export function hidePrayerNotification(): boolean {
  try { return native?.hidePrayerNotification() ?? false; } catch { return false; }
}
