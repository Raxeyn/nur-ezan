import { requireOptionalNativeModule } from 'expo';

interface NurWidgetNative {
  refresh(): boolean;
  preview(kind: string): Promise<string | null>;
  pin(kind: string): boolean;
  isLockServiceEnabled(): boolean;
  refreshLockOverlay(preview: boolean): boolean;
}

// Yalnızca Android'de ve modülü içeren bir derlemede vardır (Expo Go / iOS / web'de null).
const native = requireOptionalNativeModule<NurWidgetNative>('NurWidget');

export const isWidgetModuleAvailable = native != null;

/** Ana ekrandaki widget'ları ve bildirim panelindeki vakit kartını kayıtlı veriyle yeniden çizer. */
export function refreshWidgets(): boolean {
  try {
    return native?.refresh() ?? false;
  } catch {
    return false;
  }
}

/** Widget'ın telefondaki gerçek çizimi (data URI); yerel modül yoksa null. */
export async function widgetPreview(kind: string): Promise<string | null> {
  try {
    return (await native?.preview(kind)) ?? null;
  } catch {
    return null;
  }
}

/** Sistemin "ana ekrana ekle" penceresini açar; desteklenmiyorsa false. */
export function pinWidget(kind: string): boolean {
  try {
    return native?.pin(kind) ?? false;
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
