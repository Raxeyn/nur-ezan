import { requireOptionalNativeModule } from 'expo';

interface NurWidgetNative {
  refresh(): number;
  refreshPrayerNotification(): boolean;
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

/** Bildirim panelindeki vakit kartını kayıtlı veriyle günceller / kaldırır. Yerel modül yoksa false. */
export function refreshPrayerNotification(): boolean {
  try {
    return native?.refreshPrayerNotification() ?? false;
  } catch {
    return false;
  }
}
