import * as Application from 'expo-application';
import * as Device from 'expo-device';
import * as IntentLauncher from 'expo-intent-launcher';
import { Linking, Platform } from 'react-native';
import { STORE } from './premium';

export interface BrandTip {
  brand: string;
  steps: string;
}

const BRAND_TIPS: Record<string, string> = {
  xiaomi: 'Ayarlar → Uygulamalar → Taha → Pil tasarrufu: "Kısıtlama yok" seçin ve "Otomatik başlat"ı açın.',
  redmi: 'Ayarlar → Uygulamalar → Taha → Pil tasarrufu: "Kısıtlama yok" seçin ve "Otomatik başlat"ı açın.',
  poco: 'Ayarlar → Uygulamalar → Taha → Pil tasarrufu: "Kısıtlama yok" seçin ve "Otomatik başlat"ı açın.',
  samsung: 'Ayarlar → Pil → Arka plan kullanım sınırları → "Hiç uyumayan uygulamalar" listesine Taha’yı ekleyin.',
  huawei: 'Ayarlar → Pil → Uygulama başlatma → Taha → "Manuel yönet" ve tüm anahtarları açın.',
  honor: 'Ayarlar → Pil → Uygulama başlatma → Taha → "Manuel yönet" ve tüm anahtarları açın.',
  oppo: 'Ayarlar → Pil → Taha → "Arka planda çalışmaya izin ver" ve "Otomatik başlat"ı açın.',
  realme: 'Ayarlar → Pil → Taha → "Arka planda çalışmaya izin ver" ve "Otomatik başlat"ı açın.',
  oneplus: 'Ayarlar → Pil → Pil optimizasyonu → Taha → "Optimize etme".',
  vivo: 'Ayarlar → Pil → Arka planda yüksek güç tüketimi → Taha’ya izin verin.',
};

export function getBrandTip(): BrandTip {
  const brand = (Device.manufacturer ?? Device.brand ?? 'Android').toLowerCase();
  const key = Object.keys(BRAND_TIPS).find((k) => brand.includes(k));
  return {
    brand: Device.manufacturer ?? 'Android',
    steps: key ? BRAND_TIPS[key] : 'Ayarlar → Pil → Pil optimizasyonu → Taha → "Optimize etme" seçin.',
  };
}

/** Pil optimizasyonundan muafiyet ister; olmazsa uygulama ayarlarını açar. */
export async function openBatteryOptimization(): Promise<void> {
  if (Platform.OS !== 'android') {
    await Linking.openSettings();
    return;
  }
  const pkg = Application.applicationId ?? 'com.nur.ezan';
  // Play sürümünde doğrudan muafiyet isteme izni yoktur; telefonun pil listesi açılır
  if (STORE !== 'play') {
    try {
      await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, { data: `package:${pkg}` });
      return;
    } catch {}
  }
  try {
    await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
    return;
  } catch {}
  await openAppDetails();
}

/** Xiaomi gibi markalarda "Otomatik başlat" ekranını açmayı dener. */
export async function openAutoStart(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const brand = (Device.manufacturer ?? '').toLowerCase();
  const targets: { packageName: string; className: string }[] = [];
  if (/xiaomi|redmi|poco/.test(brand)) targets.push({ packageName: 'com.miui.securitycenter', className: 'com.miui.permcenter.autostart.AutoStartManagementActivity' });
  if (/huawei|honor/.test(brand)) targets.push({ packageName: 'com.huawei.systemmanager', className: 'com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity' });
  if (/oppo|realme/.test(brand)) targets.push({ packageName: 'com.coloros.safecenter', className: 'com.coloros.safecenter.permission.startup.StartupAppListActivity' });
  if (/vivo/.test(brand)) targets.push({ packageName: 'com.vivo.permissionmanager', className: 'com.vivo.permissionmanager.activity.BgStartUpManagerActivity' });
  if (/samsung/.test(brand)) targets.push({ packageName: 'com.samsung.android.lool', className: 'com.samsung.android.sm.battery.ui.BatteryActivity' });
  for (const t of targets) {
    try {
      await IntentLauncher.startActivityAsync('android.intent.action.MAIN', t);
      return;
    } catch {}
  }
  await openAppDetails();
}

/** Android 12+ tam zamanlı alarm izni (ezanın dakikası dakikasına okunması için). */
export async function openExactAlarmSettings(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.REQUEST_SCHEDULE_EXACT_ALARM, { data: `package:${Application.applicationId ?? 'com.nur.ezan'}` });
  } catch {
    await openAppDetails();
  }
}

export async function openAppDetails(): Promise<void> {
  try {
    await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.APPLICATION_DETAILS_SETTINGS, { data: `package:${Application.applicationId ?? 'com.nur.ezan'}` });
  } catch {
    await Linking.openSettings();
  }
}

/** Telefonun erişilebilirlik ayarları (Taha kilit ekranı hizmeti buradan açılır). */
export async function openAccessibilitySettings(): Promise<void> {
  try {
    await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.ACCESSIBILITY_SETTINGS);
  } catch {
    await openAppDetails();
  }
}
