import { requireOptionalNativeModule } from 'expo';

interface NurWidgetNative {
  refresh(): boolean;
  preview(kind: string): Promise<string | null>;
  pin(kind: string): boolean;
  isLockServiceEnabled(): boolean;
  refreshLockOverlay(preview: boolean): boolean;
  paperPreview(config: string): Promise<string | null>;
  applyPaper(): Promise<boolean>;
  health(channelId: string): SoundHealth | null;
  raiseAlarmVolume(): boolean;
  customSoundChannel(uri: string, name: string): Promise<string | null>;
}

/** Ezanın duyulmasını ve vaktinde çalmasını etkileyen telefon ayarları */
export interface SoundHealth {
  notifications: boolean;
  exact: boolean;
  alarmVolume: number;
  alarmMax: number;
  /** "Tam sessizlik": alarmlar da susar */
  totalSilence: boolean;
  /** Pil kısıtlamasından muaf */
  battery: boolean;
  /** Seçili sesin bildirim kanalı telefon ayarlarından kapatılmış ya da sessize alınmış mı (kanal yoksa null) */
  channelOn: boolean | null;
  channelSound: boolean | null;
  /** Telefonun en yakın alarmı Taha'nınsa anı (ms) */
  nextAlarm: number | null;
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

export function readSoundHealth(channelId: string): SoundHealth | null {
  try {
    return native?.health(channelId) ?? null;
  } catch {
    return null;
  }
}

/** Alarm sesini duyulur düzeye getirir; telefon izin vermezse false. */
export function raiseAlarmVolume(): boolean {
  try {
    return native?.raiseAlarmVolume() ?? false;
  } catch {
    return false;
  }
}

/** Kullanıcının ses dosyasını, uygulama kapalıyken de çalan bir bildirim kanalına bağlar; olmazsa null. */
export async function customSoundChannel(uri: string, name: string): Promise<string | null> {
  try {
    return (await native?.customSoundChannel(uri, name)) ?? null;
  } catch {
    return null;
  }
}

/** Kilit ekranı kartının gerçek çizimi; yoksa null. */
export async function paperPreview(config: object): Promise<string | null> {
  try {
    return (await native?.paperPreview(JSON.stringify(config))) ?? null;
  } catch {
    return null;
  }
}

/** Kayıtlı ayarı kilit ekranına uygular (açıksa çizer, kapalıysa kaldırır). Önce syncWidgetData bitmiş olmalıdır. */
export async function applyPaper(): Promise<boolean> {
  try {
    return (await native?.applyPaper()) ?? false;
  } catch {
    return false;
  }
}
