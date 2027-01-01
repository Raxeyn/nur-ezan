import * as Application from 'expo-application';
import * as Device from 'expo-device';
import * as IntentLauncher from 'expo-intent-launcher';
import { Linking, Platform } from 'react-native';
import { STORE } from './magaza';

export interface BrandTip {
  brand: string;
  steps: string;
}

const XIAOMI = 'Ayarlar → Uygulamalar → Taha → Pil tasarrufu: "Kısıtlama yok" seç ve "Otomatik başlat"ı aç.';
const HUAWEI = 'Ayarlar → Pil → Uygulama başlatma → Taha → "Manuel yönet"i seç, bütün düğmeleri aç.';
const OPPO = 'Ayarlar → Pil → Taha → "Arka planda çalışmaya izin ver" ve "Otomatik başlat"ı aç.';
const TECNO = 'Phone Master uygulaması → Otomatik başlatma → Taha’yı aç. Sonra Ayarlar → Uygulamalar → Taha → Pil: "Kısıtlanmamış" seç.';
const BRAND_TIPS: Record<string, string> = {
  xiaomi: XIAOMI,
  redmi: XIAOMI,
  poco: XIAOMI,
  samsung: 'Ayarlar → Pil → Arka plan kullanım sınırları → "Hiç uyumayan uygulamalar" listesine Taha’yı ekle.',
  huawei: HUAWEI,
  honor: HUAWEI,
  oppo: OPPO,
  realme: OPPO,
  oneplus: OPPO,
  vivo: 'Ayarlar → Pil → Arka planda yüksek güç tüketimi → Taha’ya izin ver.',
  iqoo: 'Ayarlar → Pil → Arka planda yüksek güç tüketimi → Taha’ya izin ver.',
  tecno: TECNO,
  infinix: TECNO,
  itel: TECNO,
  asus: 'Ayarlar → Pil → PowerMaster → Otomatik başlatma yöneticisi → Taha’yı aç.',
  meizu: 'Ayarlar → Uygulamalar → Taha → İzinler → Arka planda çalışma: "İzin ver" seç.',
};

/** Üretici ya da marka adı (Redmi, Poco ve iQOO telefonlar üreticisini farklı yazabilir) */
const brandKey = () => {
  const name = `${Device.manufacturer ?? ''} ${Device.brand ?? ''}`.toLowerCase();
  return Object.keys(BRAND_TIPS).find((k) => name.includes(k));
};

export function getBrandTip(): BrandTip {
  const key = brandKey();
  return {
    brand: Device.manufacturer ?? 'Android',
    steps: key ? BRAND_TIPS[key] : 'Ayarlar → Uygulamalar → Taha → Pil: "Kısıtlanmamış" ya da "Optimize etme" seç.',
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

/** Markaların "otomatik başlat" sayfaları. Modele göre adı değişir: sırayla denenir, ilk açılan kalır. */
const AUTOSTART: [RegExp, [packageName: string, className: string][]][] = [
  [/xiaomi|redmi|poco/, [['com.miui.securitycenter', 'com.miui.permcenter.autostart.AutoStartManagementActivity']]],
  [
    /honor/,
    [
      ['com.hihonor.systemmanager', 'com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity'],
      ['com.huawei.systemmanager', 'com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity'],
    ],
  ],
  [
    /huawei/,
    [
      ['com.huawei.systemmanager', 'com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity'],
      ['com.huawei.systemmanager', 'com.huawei.systemmanager.optimize.process.ProtectActivity'],
    ],
  ],
  [
    /oppo|realme|oneplus/,
    [
      ['com.oplus.safecenter', 'com.oplus.safecenter.startupapp.view.StartupAppListActivity'],
      ['com.coloros.safecenter', 'com.coloros.safecenter.permission.startup.StartupAppListActivity'],
      ['com.coloros.safecenter', 'com.coloros.safecenter.startupapp.StartupAppListActivity'],
      ['com.oneplus.security', 'com.oneplus.security.chainlaunch.view.ChainLaunchAppListActivity'],
    ],
  ],
  [
    /vivo|iqoo/,
    [
      ['com.vivo.permissionmanager', 'com.vivo.permissionmanager.activity.BgStartUpManagerActivity'],
      ['com.iqoo.secure', 'com.iqoo.secure.ui.phoneoptimize.BgStartUpManager'],
    ],
  ],
  [/samsung/, [['com.samsung.android.lool', 'com.samsung.android.sm.battery.ui.BatteryActivity']]],
  [/tecno|infinix|itel/, [['com.transsion.phonemaster', 'com.cyin.himgr.autostart.AutoStartActivity']]],
  [/asus/, [['com.asus.mobilemanager', 'com.asus.mobilemanager.autostart.AutoStartActivity']]],
];

/** Xiaomi gibi markalarda "Otomatik başlat" ekranını açmayı dener; yoksa Taha'nın uygulama bilgisi açılır. */
export async function openAutoStart(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const brand = `${Device.manufacturer ?? ''} ${Device.brand ?? ''}`.toLowerCase();
  const targets = (AUTOSTART.find(([re]) => re.test(brand))?.[1] ?? []).map(([packageName, className]) => ({ packageName, className }));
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

/** Taha'nın bildirim ayarları (kilit ekranında gösterme buradan açılır). */
export async function openNotificationSettings(): Promise<void> {
  try {
    await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.APP_NOTIFICATION_SETTINGS, { extra: { 'android.provider.extra.APP_PACKAGE': Application.applicationId ?? 'com.nur.ezan' } });
  } catch {
    await openAppDetails();
  }
}
