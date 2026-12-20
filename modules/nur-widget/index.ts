import { requireOptionalNativeModule } from 'expo';

interface NurWidgetNative {
  refresh(): number;
  showPrayerNotification(options: {
    prayer: string;
    time: string;
    remainingMs: number;
    location: string;
    hijri: string;
    timesCsv: string;
    nextIndex: number;
    progress: number;
    accent: string;
  }): boolean;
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

export function showPrayerNotification(
  options: Parameters<NurWidgetNative['showPrayerNotification']>[0],
): boolean {
  try { return native?.showPrayerNotification(options) ?? false; } catch { return false; }
}

export function hidePrayerNotification(): boolean {
  try { return native?.hidePrayerNotification() ?? false; } catch { return false; }
}
