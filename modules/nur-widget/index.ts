import { requireOptionalNativeModule } from 'expo';

interface NurWidgetNative {
  refresh(): number;
  refreshPrayerNotification(): boolean;
  isLockServiceEnabled(): boolean;
  refreshLockOverlay(preview: boolean): boolean;
}

// Yalnızca Android'de ve modülü içeren bir derlemede vardır (Expo Go / iOS / web'de null).
const native = requireOptionalNativeModule<NurWidgetNative>('NurWidget');

export const isWidgetModuleAvailable = native != null;

/** Ana ekrandaki tüm Taha widget'larını yeniden çizer. Yerleştirilmiş widget sayısını döndürür. */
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

/** Kilit ekranı hizmeti telefonun erişilebilirlik ayarından açılmış mı? */
export function isLockServiceEnabled(): boolean {
  try {
    return native?.isLockServiceEnabled() ?? false;
  } catch {
    return false;
  }
}

/** Kilit ekranındaki vakti günceller; preview: uygulamanın üstünde 5 sn gösterir. */
export function refreshLockOverlay(preview = false): boolean {
  try {
    return native?.refreshLockOverlay(preview) ?? false;
  } catch {
    return false;
  }
}
