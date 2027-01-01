import { APP_NAME } from '@/constants/app';
import * as Notifications from 'expo-notifications';
import { Alert, Platform } from 'react-native';
import { isWidgetModuleAvailable } from '@/modules/nur-widget';
import { PRAYER_LABELS, type PrayerKey } from '@/constants/prayers';
import { ADHAN_SOUNDS, ALERT_SOUNDS, getAlertSound, getSound, LEGACY_ADHAN_CHANNEL_IDS, LEGACY_ALERT_CHANNEL_IDS, noVibrateChannelId, PRE_ALERT } from '@/constants/sounds';
import { BRAND_ACCENT, notificationAccent } from '@/constants/theme';
import { ayetOfDay } from '@/data/ayetler';
import { getUpcomingEvents, type ReligiousEvent } from './eventsService';
import { flattenMoments, getCurrentAndNext, getTodayTimes, toDate, type DayTimes } from './prayerTimeService';
import { loadTracker, NAMAZ_LABELS, type TrackedPrayer } from './prayerTracker';
import type { PrayerNotif, Settings } from './settings';
import { KEYS, readJSON, writeJSON } from './storage';
import { syncWidgetData } from './widgetService';

export type NotificationKind = 'adhan' | 'vakit' | 'pre' | 'sticky' | 'kabul' | 'hijri' | 'special' | 'update';

export interface NurNotificationData extends Record<string, unknown> {
  kind: NotificationKind;
  prayer?: PrayerKey;
  /** Vaktin ait olduğu gün (YYYY-MM-DD) — bildirimden namaz işaretlemek için */
  date?: string;
  /** Güncelleme bildirimi: yeni APK mı, hazır indirilmiş arayüz güncellemesi mi */
  update?: 'apk' | 'ota';
  /** Özel (kullanıcının eklediği) MP3 ezan: ön planda uygulama içinden çalınır */
  custom?: boolean;
  /** Özel gün: dokununca açılacak kart şablonu (data/kartlar.ts) */
  kart?: string;
}

const SCHEDULE_DAYS = 7;
const MAX_PENDING = Platform.OS === 'ios' ? 60 : 120;
const SILENT_CHANNEL_ID = 'nur-sessiz-v1';
/** Cuma, kandil ve bayram mesajları: ekranın üstünde kısa süre görünür */
export const SPECIAL_CHANNEL_ID = 'nur-ozel-gun-v1';
/** Vakit bildirimi: ses yok, titreşim var / ses ve titreşim yok (sadece görsel) */
const VAKIT_SILENT_VIBRATE_CHANNEL_ID = 'vakit-sessiz-v1';
const VAKIT_VISUAL_CHANNEL_ID = 'vakit-gorsel-v1';
const STICKY_CHANNEL_ID = 'nur-kilit-v1';
const NOTIFICATION_DEFAULT_CHANNEL = { channelId: 'nur-bildirim-varsayilan-v2' };
const LEGACY_DEFAULT_CHANNEL_ID = 'nur-bildirim-varsayilan-v1';
const STICKY_NOTIFICATION_ID = 'nur-sticky-prayer-bar';
const UPDATE_CHANNEL_ID = 'nur-guncelleme-v1';
const UPDATE_NOTIFICATION_ID = 'nur-guncelleme';

/** Namaz sonrası bildirimdeki "Kıldım" düğmesi (kategori kimliğinde ':' ve '-' kullanılamaz) */
const TRACK_CATEGORY_ID = 'namaz_takip';
export const ACTION_PRAYED = 'kildim';
const kabulId = (date: string, prayer: PrayerKey) => `nur-kabul-${date}-${prayer}`;

/** Vakit zaten işaretlendiyse namaz sonrası hatırlatmayı kaldırır (kurulmuş ya da gösterilmiş olabilir). */
export async function cancelKabulReminder(date: string, prayer: TrackedPrayer): Promise<void> {
  const id = kabulId(date, prayer);
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
  await Notifications.dismissNotificationAsync(id).catch(() => {});
}

/** "Yeni sürüm" bildirimi; dokununca uygulama açılır ve güncelleme başlatılır. İzin yoksa false. */
export async function notifyUpdate(kind: 'apk' | 'ota', version?: string): Promise<boolean> {
  try {
    if (!(await Notifications.getPermissionsAsync()).granted) return false;
    await ensureChannels();
    await Notifications.scheduleNotificationAsync({
      identifier: UPDATE_NOTIFICATION_ID,
      content: {
        title: kind === 'apk' ? `Taha ${version ?? ''} yayınlandı 🎉`.replace('  ', ' ') : 'Taha güncellendi 🎉',
        body: kind === 'apk' ? 'Yeni sürümü indirip kurmak için dokun.' : 'Yenilikler indirildi. Görmek için dokun.',
        color: BRAND_ACCENT,
        data: { kind: 'update', update: kind } satisfies NurNotificationData,
      },
      trigger: Platform.OS === 'android' ? { channelId: UPDATE_CHANNEL_ID } : null,
    });
    return true;
  } catch {
    return false;
  }
}

const GENTLE_LINES: Record<PrayerKey, string> = {
  imsak: '“Bana dua edin, size icabet edeyim.” (Mü’min 40:60) · Güne bir secdeyle başla.',
  gunes: '',
  ogle: '“Kalpler ancak Allah’ı anmakla huzur bulur.” (Ra’d 13:28) · Kısa bir mola vakti.',
  ikindi: '“Namaz müminlere vakitli olarak farz kılınmıştır.” (Nisâ 4:103) · Rabbine yönel.',
  aksam: '“Rabbini hamd ile tesbih et ve secde edenlerden ol.” (Hicr 15:98) · Akşam vakti girdi. 🤍',
  yatsi: '“Kulun Rabbine en yakın olduğu an secde anıdır.” (Müslim) · Günü huzurla kapat.',
};

function formatStickyGrid(t: DayTimes['times'], nextKey?: PrayerKey): string {
  const cell = (k: PrayerKey, label: string) => `${nextKey === k ? '▸ ' : ''}${label} ${t[k]}`;
  return `${cell('imsak', 'İmsak')}  ·  ${cell('gunes', 'Güneş')}  ·  ${cell('ogle', 'Öğle')}\n${cell('ikindi', 'İkindi')}  ·  ${cell('aksam', 'Akşam')}  ·  ${cell('yatsi', 'Yatsı')}`;
}

/**
 * Ezan sesi alarm ses akışında çalar: telefon titreşim/sessiz modundayken ya da bildirim sesi kısıkken de
 * ezan duyulur (bazı telefonlarda ezanın hiç okunmamasının ana nedeni buydu). Rahatsız Etmeyin moduna uyulur.
 */
const ADHAN_AUDIO: Notifications.NotificationChannelInput['audioAttributes'] = {
  usage: Notifications.AndroidAudioUsage.ALARM,
  contentType: Notifications.AndroidAudioContentType.SONIFICATION,
};

let channelsPromise: Promise<void> | null = null;

/** Kanalları oturum başına bir kez kurar (aynı anda gelen çağrılar aynı işi bekler; hata olursa tekrar denenir). */
export function ensureChannels(): Promise<void> {
  if (Platform.OS !== 'android') return Promise.resolve();
  if (!channelsPromise) {
    channelsPromise = createChannels().catch((e) => {
      channelsPromise = null;
      throw e;
    });
  }
  return channelsPromise;
}

async function createChannels(): Promise<void> {
  for (const id of [...PRE_ALERT.legacyChannelIds, ...LEGACY_ADHAN_CHANNEL_IDS, ...LEGACY_ALERT_CHANNEL_IDS, LEGACY_DEFAULT_CHANNEL_ID]) {
    await Notifications.deleteNotificationChannelAsync(id).catch(() => {});
  }
  for (const s of ADHAN_SOUNDS) {
    await Notifications.setNotificationChannelAsync(s.channelId, {
      name: `Ezan – ${s.label}`,
      description: 'Vakit girdiğinde ezan okur',
      importance: Notifications.AndroidImportance.MAX,
      sound: s.file,
      audioAttributes: ADHAN_AUDIO,
      vibrationPattern: [0, 400, 250, 400],
      lightColor: '#F5C26B',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      bypassDnd: false,
    });
    // Titreşimi kapalı seçen vakitler için aynı ezan sesi, titreşimsiz kanal (Android'de titreşim kanala bağlıdır)
    await Notifications.setNotificationChannelAsync(noVibrateChannelId(s), {
      name: `Ezan – ${s.label} (titreşimsiz)`,
      description: 'Vakit girdiğinde ezan okur, titreşim yok',
      importance: Notifications.AndroidImportance.MAX,
      sound: s.file,
      audioAttributes: ADHAN_AUDIO,
      enableVibrate: false,
      lightColor: '#F5C26B',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      bypassDnd: false,
    });
  }
  await Notifications.setNotificationChannelAsync(PRE_ALERT.channelId, {
    name: 'Vakit Öncesi Uyarı',
    description: 'Vakit girmeden önce (5–30 dk) kısa uyarı',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 200],
  });
  await Notifications.setNotificationChannelAsync(PRE_ALERT.noVibrateChannelId, {
    name: 'Vakit Öncesi Uyarı (titreşimsiz)',
    description: 'Vakit girmeden önce (5–30 dk) kısa uyarı, titreşim yok',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    enableVibrate: false,
  });
  for (const a of ALERT_SOUNDS) {
    await Notifications.setNotificationChannelAsync(a.channelId, {
      name: `Uyarı – ${a.label}`,
      description: 'Vakit girdiğinde seçili kısa ses çalar',
      importance: Notifications.AndroidImportance.MAX,
      sound: a.file,
      audioAttributes: ADHAN_AUDIO,
      vibrationPattern: [0, 200],
      lightColor: '#F5C26B',
    });
    await Notifications.setNotificationChannelAsync(noVibrateChannelId(a), {
      name: `Uyarı – ${a.label} (titreşimsiz)`,
      description: 'Vakit girdiğinde seçili kısa ses çalar, titreşim yok',
      importance: Notifications.AndroidImportance.MAX,
      sound: a.file,
      audioAttributes: ADHAN_AUDIO,
      enableVibrate: false,
      lightColor: '#F5C26B',
    });
  }
  await Notifications.setNotificationChannelAsync(VAKIT_SILENT_VIBRATE_CHANNEL_ID, {
    name: 'Vakit Bildirimi (Sessiz, titreşimli)',
    description: 'Ses çalmadan sadece titreşimle vakit bildirimi',
    importance: Notifications.AndroidImportance.HIGH,
    sound: null,
    vibrationPattern: [0, 300, 200, 300],
    lightColor: '#F5C26B',
  });
  await Notifications.setNotificationChannelAsync(VAKIT_VISUAL_CHANNEL_ID, {
    name: 'Vakit Bildirimi (Sadece görsel)',
    description: 'Ses ve titreşim olmadan yalnızca görsel vakit bildirimi',
    importance: Notifications.AndroidImportance.HIGH,
    sound: null,
    enableVibrate: false,
    lightColor: '#F5C26B',
  });
  await Notifications.setNotificationChannelAsync(SILENT_CHANNEL_ID, {
    name: 'Manevî Hatırlatmalar (Sessiz)',
    description: 'Ramazan, Kandil, Cuma ve namaz sonrası sessiz tebrikler',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: null,
    enableVibrate: false,
    lightColor: '#F5C26B',
  });
  await Notifications.setNotificationChannelAsync(SPECIAL_CHANNEL_ID, {
    name: 'Cuma, Kandil ve Bayram',
    description: 'Kandilden bir gün önce haber verir; cuma, kandil ve bayram günü tebrik eder',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 200],
    lightColor: '#F5C26B',
  });
  for (const vibrate of [true, false]) {
    await Notifications.setNotificationChannelAsync(vibrate ? NOTIFICATION_DEFAULT_CHANNEL.channelId : noVibrateChannelId(NOTIFICATION_DEFAULT_CHANNEL), {
      name: `Vakit Bildirimi (telefonun sesi${vibrate ? '' : ', titreşimsiz'})`,
      description: 'Vakit girdiğinde telefonun bildirim sesi çalar',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      audioAttributes: ADHAN_AUDIO,
      ...(vibrate ? { vibrationPattern: [0, 300, 200, 300] } : { enableVibrate: false }),
      lightColor: '#B9A6FF',
    });
  }
  await Notifications.setNotificationChannelAsync(UPDATE_CHANNEL_ID, {
    name: 'Uygulama Güncellemeleri',
    description: 'Yeni Taha sürümü yayınlandığında haber verir',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: null,
    enableVibrate: false,
    lightColor: '#F5C26B',
  });
  await Notifications.setNotificationCategoryAsync(TRACK_CATEGORY_ID, [
    { identifier: ACTION_PRAYED, buttonTitle: 'Kıldım ✓', options: { opensAppToForeground: true } },
  ]).catch(() => {});
  // Yerel kart kendi kanalını kurar (eski kanalın ayarını taşır)
  if (isWidgetModuleAvailable) return;
  await Notifications.setNotificationChannelAsync(STICKY_CHANNEL_ID, {
    name: 'Kilit ekranı vakit kartı',
    description: 'Kilit ekranında ve bildirim panelinde sıradaki vakti sessizce gösterir',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: null,
    enableVibrate: false,
    lightColor: '#F5C26B',
  });
}

/**
 * Android 12+ tam zamanlı alarm izni (ezanın dakikasında çalması için).
 * app.json'da SCHEDULE_EXACT_ALARM ve USE_EXACT_ALARM tanımlı: Android 13+ ikincisiyle otomatik verilir.
 * iOS ve eski Android'de her zaman true.
 */
export async function isExactAlarmGranted(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return (await Notifications.getExactAlarmPermissionsAsync()).granted;
  } catch {
    return true;
  }
}

/**
 * Tam zamanlı alarm izni kapalıysa (Android 14+'da yeni kurulumlarda varsayılan olarak kapalı olabilir) kullanıcıya
 * nedenini açıklayıp ayar ekranını açar. Rahatsız etmemek için en fazla günde bir sorar.
 * İzin verilip uygulamaya dönülünce bildirimler PrayerContext'te yeniden kurulur.
 */
export async function promptExactAlarmIfNeeded({ force = false } = {}): Promise<void> {
  if (Platform.OS !== 'android' || (await isExactAlarmGranted())) return;
  const last = (await readJSON<number>(KEYS.lastExactAlarmPrompt)) ?? 0;
  if (!force && Date.now() - last < 86400000) return;
  await writeJSON(KEYS.lastExactAlarmPrompt, Date.now());
  Alert.alert(
    'Ezan tam vaktinde okunsun',
    'Telefonun alarm izni kapalı. Bu yüzden ezan 10 dakika kadar geç okunabilir.\n\nAçılan sayfada Taha’nın yanındaki düğmeyi aç, sonra geri dön. Bir kez yapman yeterli.',
    [
      { text: 'Sonra', style: 'cancel' },
      { text: 'İzni aç', onPress: () => void Notifications.requestExactAlarmPermissionsAsync().catch(() => {}) },
    ],
  );
}

export async function requestNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const res = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return res.granted;
}

/**
 * Bildirim çubuğundaki sabit vakit kartını günceller. Android'de kartı yerel kod çizer ve uygulama kapalıyken de
 * kendisi yeniler (NurPrayerNotification.java); burada yalnızca verisi yazılır. Diğer ortamlarda düz bildirime düşer.
 */
export async function updateStickyPrayerBar(days: DayTimes[], settings: Settings, locationLabel: string): Promise<void> {
  if (isWidgetModuleAvailable) {
    // Eski sürümden kalmış düz bildirim varsa kaldır
    await Notifications.dismissNotificationAsync(STICKY_NOTIFICATION_ID).catch(() => {});
    await ensureChannels();
    await syncWidgetData(days, settings, locationLabel);
    return;
  }
  if (!settings.stickyBarEnabled || days.length === 0) {
    await Notifications.dismissNotificationAsync(STICKY_NOTIFICATION_ID).catch(() => {});
    return;
  }
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;

  await ensureChannels();
  const now = new Date();
  const today = getTodayTimes(days, now);
  if (!today) {
    // önbellek eskimiş: yanlış gün göstermektense çubuğu kaldır
    await Notifications.dismissNotificationAsync(STICKY_NOTIFICATION_ID).catch(() => {});
    return;
  }
  const { next } = getCurrentAndNext(days, now);
  const t = today.times;
  const accent = notificationAccent(settings.accent, settings.appTheme);
  const style = settings.stickyBarStyle ?? 'detailed';
  const showHijri = settings.stickyShowHijri ?? true;

  const nextName = next ? PRAYER_LABELS[next.key] : 'İmsak';
  const nextTime = next ? t[next.key] : t.imsak;
  const diffMin = next ? Math.max(1, Math.round((next.at.getTime() - now.getTime()) / 60000)) : 0;
  const rem = diffMin >= 60 ? `${Math.floor(diffMin / 60)} sa ${diffMin % 60} dk` : `${diffMin} dk`;

  const title = next ? `${nextName} ${nextTime} · ${rem} kaldı` : `İmsak ${t.imsak}`;
  const hijriPart = `${today.hijri.day} ${today.hijri.monthName}`;
  const subtitle = showHijri ? `${hijriPart} · ${locationLabel}` : locationLabel;

  let body: string;
  if (style === 'compact') {
    body = `▸ ${nextName} ${nextTime}  ·  ${locationLabel}`;
  } else if (style === 'spiritual') {
    const ayet = ayetOfDay();
    body = `${formatStickyGrid(t, next?.key)}\n“${ayet.meaning}” (${ayet.ref})`;
  } else {
    body = formatStickyGrid(t, next?.key);
  }

  await Notifications.scheduleNotificationAsync({
    identifier: STICKY_NOTIFICATION_ID,
    content: {
      title,
      subtitle,
      body,
      sticky: true,
      autoDismiss: false,
      color: accent,
      data: { kind: 'sticky' } satisfies NurNotificationData,
    },
    trigger: Platform.OS === 'android' ? { channelId: STICKY_CHANNEL_ID } : null,
  });
}

export interface NotifPlan {
  channelId: string;
  /** Bildirim içeriğine yazılacak ses (Android 8+ gerçek ses kanaldan gelir; iOS ve eski Android için) */
  sound: string | false;
  kind: NotificationKind;
  /** Özel MP3 ezan seçili: ön planda uygulama içinden çalınır, bildirim sesi susturulur */
  custom: boolean;
}

/** Bir vaktin ayarına göre hangi kanal/ses/kind ile bildirim gösterileceği. */
export function planFor(cfg: PrayerNotif, settings: Pick<Settings, 'adhanSound' | 'customSound'>, stage: 'at' | 'pre'): NotifPlan {
  if (cfg.mode === 'gorsel' || (cfg.mode === 'sessiz' && !cfg.vibrate)) {
    return { channelId: VAKIT_VISUAL_CHANNEL_ID, sound: false, kind: stage === 'pre' ? 'pre' : 'vakit', custom: false };
  }
  if (cfg.mode === 'sessiz') {
    return { channelId: VAKIT_SILENT_VIBRATE_CHANNEL_ID, sound: false, kind: stage === 'pre' ? 'pre' : 'vakit', custom: false };
  }

  const chosen = cfg.sound !== 'varsayilan' ? cfg.sound : settings.adhanSound;
  // Vakit öncesi uyarı her zaman telefonun bildirim sesiyle gelir. Seçili ses çalsaydı vakit girmiş sanılırdı.
  if (stage === 'pre') {
    return { channelId: cfg.vibrate ? PRE_ALERT.channelId : PRE_ALERT.noVibrateChannelId, sound: 'default', kind: 'pre', custom: false };
  }
  const pick = (c: { channelId: string }) => (cfg.vibrate ? c.channelId : noVibrateChannelId(c));
  if (chosen === 'custom') {
    const channelId = settings.customSound?.channelId;
    // Dosya kendi kanalına bağlandıysa uygulama kapalıyken de çalar; bağlanamadıysa uygulama açıkken içeriden çalınır
    if (channelId) return { channelId: pick({ channelId }), sound: 'default', kind: 'adhan', custom: false };
    return { channelId: pick(NOTIFICATION_DEFAULT_CHANNEL), sound: 'default', kind: 'adhan', custom: true };
  }
  if (chosen === 'sistem') return { channelId: pick(NOTIFICATION_DEFAULT_CHANNEL), sound: 'default', kind: 'vakit', custom: false };
  const alert = getAlertSound(chosen as Parameters<typeof getAlertSound>[0]);
  if (alert) return { channelId: pick(alert), sound: alert.file, kind: 'vakit', custom: false };
  const sound = getSound(chosen as Parameters<typeof getSound>[0]);
  return { channelId: pick(sound), sound: sound.file, kind: 'adhan', custom: false };
}

type ScheduleInput = Parameters<typeof Notifications.scheduleNotificationAsync>[0];

/** Tek bir bildirimi kurar; biri hata verse de (geçersiz tarih, kanal vb.) diğerleri kurulmaya devam eder. */
async function safeSchedule(req: ScheduleInput): Promise<boolean> {
  try {
    await Notifications.scheduleNotificationAsync(req);
    return true;
  } catch {
    return false;
  }
}

/**
 * Ezan ve vakit öncesi uyarı için Android'de `setAlarmClock()` kullanılır: sistem ve üretici pil tasarrufu
 * (Xiaomi, Samsung, Huawei, Oppo…) bu alarmları ertelemez, ezan dakikası dakikasına okunur.
 * Tam zamanlı alarm izni yoksa kütüphane kendiliğinden normal zamanlamaya düşer.
 */
const CRITICAL_DELIVERY: Notifications.NotificationDelivery = 'alarmClock';

/** Son kurulum anı ve o andaki tam zamanlı alarm izni (ön plana dönüşte yeniden kurulum kararı için). */
let lastSchedule: { at: number; exact: boolean; tz: number } | null = null;

/** Önceki kurulum bitmeden yenisi başlamasın (iki kurulumun iç içe geçmesi bildirimleri çoğaltıyor / siliyordu). */
let scheduleQueue: Promise<unknown> = Promise.resolve();

/**
 * Ön plana dönüşte bildirimler yeniden kurulmalı mı? Son kurulumdan beri tam zamanlı alarm izni değiştiyse
 * (izin sonradan verildiyse eski alarmlar gecikmeli kalır), saat dilimi değiştiyse veya kurulum 6 saatten eskiyse true.
 */
export async function needsReschedule(): Promise<boolean> {
  if (!lastSchedule) return false;
  if (Date.now() - lastSchedule.at > 6 * 3600000) return true;
  if (new Date().getTimezoneOffset() !== lastSchedule.tz) return true;
  return (await isExactAlarmGranted()) !== lastSchedule.exact;
}

/**
 * Önümüzdeki 7 günün vakit bildirimlerini (her vakit için ayrı ayar: ezan/sessiz/görsel, tam vakit, 5–30 dk önce, titreşim),
 * namaz sonrası "Allah kabul etsin" ve Ramazan/Kandil/Cuma sessiz bildirimlerini kurar.
 * Önce ezan ve vakit öncesi uyarılar (kronolojik) kurulur; sessiz tebrikler kalan kotaya sığdığı kadar eklenir.
 */
export function scheduleAll(days: DayTimes[], settings: Settings): Promise<number> {
  const run = scheduleQueue.then(
    () => scheduleAllNow(days, settings),
    () => scheduleAllNow(days, settings),
  );
  scheduleQueue = run.catch(() => {});
  return run;
}

/** Bir özel günün bildirimleri. Kandil akşam başlar; oruç tutmak isteyen sahura kalkabilsin diye bir akşam önce haber verilir. */
export function specialDayMessages(ev: ReligiousEvent): { at: number; title: string; body: string; kart?: string }[] {
  const id = ev.id.replace(/-\d+$/, '');
  const morning = toDate(ev.date, '09:30').getTime();
  if (ev.kind === 'kandil') {
    const eve = new Date(toDate(ev.date, '20:00').getTime());
    eve.setDate(eve.getDate() - 1);
    const kadir = id === 'kadir';
    return [
      {
        at: eve.getTime(),
        title: `Yarın ${ev.name} 🌙`,
        body: kadir ? 'Haberiniz olsun: yarın akşam Kadir Gecesi. Geceyi ibadet ve duayla geçirmeyi unutmayın.' : `Haberiniz olsun: yarın akşam ${ev.name}. Oruç tutmak isterseniz bu gece sahura kalkabilirsiniz.`,
      },
      {
        at: morning,
        title: 'Hayırlı Kandiller 🕌',
        body: `Bu akşam ${ev.name}. Dualarınız kabul olsun. Dokun, sevdiklerine kart gönder.`,
        kart: id,
      },
    ];
  }
  if (ev.kind === 'bayram') return [{ at: morning, title: `${ev.name}nız mübarek olsun 🌙`, body: 'Sevdiklerinizle huzurlu bir bayram dileriz. Dokun, bayram kartı gönder.', kart: id }];
  if (ev.kind === 'ramazan') return [{ at: morning, title: 'Hayırlı Ramazanlar 🌙', body: 'Oruçlarınız ve dualarınız kabul olsun. Dokun, sevdiklerine kart gönder.', kart: id }];
  return [{ at: morning, title: ev.name, body: 'Mübarek olsun, hayırlara vesile olsun.' }];
}

/** Bir vaktin alarm kimliği: her vakit ve gün için tektir; ikinci kurulum öncekinin üzerine yazar, çoğaltmaz. */
const alarmId = (stage: 'at' | 'pre', m: { key: PrayerKey; day: DayTimes }) => `nur-${stage}-${m.day.date}-${m.key}`;
/** Çalmasına bu kadar az kalan alarma dokunulmaz (iptal edilip yeniden kurulurken ezan kaçmasın) */
const HANDS_OFF_MS = 5000;

/** Ezan kontrolü sayfasındaki deneme; yeniden kurulum onu silmez */
const TRIAL_ID = 'nur-deneme';

/** Bu kurulumda yer almayan eski alarmları kaldırır. */
async function cancelStale(keep: Set<string>): Promise<void> {
  const old = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
  for (const r of old) if (!keep.has(r.identifier) && r.identifier !== TRIAL_ID) await Notifications.cancelScheduledNotificationAsync(r.identifier).catch(() => {});
}

async function scheduleAllNow(days: DayTimes[], settings: Settings): Promise<number> {
  if (days.length === 0 || !settings.adhanEnabled) {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await writeJSON(KEYS.alarms, {});
  }
  if (days.length === 0) return 0;
  if (!settings.adhanEnabled) {
    // Ana şalter kapalı: ezan, uyarı, hatırlatma ve tebrik — hiçbiri kurulmaz
    lastSchedule = { at: Date.now(), exact: await isExactAlarmGranted(), tz: new Date().getTimezoneOffset() };
    return 0;
  }
  await ensureChannels().catch(() => {});
  const exact = await isExactAlarmGranted();

  const now = Date.now();
  // Kurulum birkaç saniye sürebilir: bu süre içinde geçmiş olacak anları atla
  const minAt = now + HANDS_OFF_MS;
  const horizon = now + SCHEDULE_DAYS * 86400000;
  let count = 0;
  // Daha önce kurulup zamanı gelmiş (okunmuş) ya da okunmak üzere olan alarmlar: vakit sonradan bir iki dakika
  // kaysa bile aynı vakit ikinci kez okunmaz
  const before = (await readJSON<Record<string, number>>(KEYS.alarms)) ?? {};
  const alarms: Record<string, number> = {};
  for (const [id, at] of Object.entries(before)) if (at <= minAt && at > now - 86400000) alarms[id] = at;
  const rung = new Set(Object.keys(alarms));
  const keep = new Set(rung);
  // Vakit bir iki dakika geri kaydıysa ve yeni an geçtiyse kurulu alarm yerinde kalır (ezan kaçmasın)
  for (const m of flattenMoments(days)) {
    const id = alarmId('at', m);
    if (before[id] > minAt && m.at.getTime() <= minAt && settings.prayerNotifs[m.key].enabled && settings.prayerNotifs[m.key].atTime) {
      alarms[id] = before[id];
      keep.add(id);
    }
  }
  const later: ScheduleInput[] = [];

  if (settings.adhanEnabled) {
    const moments = flattenMoments(days)
      .filter((m) => settings.prayerNotifs[m.key].enabled && m.at.getTime() > minAt && m.at.getTime() < horizon)
      .sort((a, b) => a.at.getTime() - b.at.getTime());

    for (const m of moments) {
      if (count >= MAX_PENDING - 2) break;
      const label = PRAYER_LABELS[m.key];
      const cfg = settings.prayerNotifs[m.key];
      const isSunrise = m.key === 'gunes';

      if (cfg.preAlert) {
        const pre = m.at.getTime() - cfg.preAlertMin * 60000;
        const id = alarmId('pre', m);
        if (pre > minAt && !rung.has(id)) {
          const plan = planFor(cfg, settings, 'pre');
          const ok = await safeSchedule({
            identifier: id,
            content: {
              title: isSunrise ? `Güneşin doğmasına ${cfg.preAlertMin} dakika var` : `${label} ezanına ${cfg.preAlertMin} dakika var`,
              body: isSunrise ? 'Sabah namazını henüz kılmadıysan vakit daralıyor.' : 'Abdest almak için güzel bir an. 💧',
              sound: plan.sound,
              color: BRAND_ACCENT,
              priority: Notifications.AndroidNotificationPriority.HIGH,
              data: { kind: plan.kind, prayer: m.key, custom: plan.custom } satisfies NurNotificationData,
            },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: pre, channelId: plan.channelId, delivery: CRITICAL_DELIVERY },
          });
          if (ok) {
            count++;
            keep.add(id);
            alarms[id] = pre;
          }
        }
      }

      const id = alarmId('at', m);
      if (!cfg.atTime || rung.has(id)) continue;
      const plan = planFor(cfg, settings, 'at');
      const ok = await safeSchedule({
        identifier: id,
        content: {
          title: isSunrise ? 'Güneş doğdu 🌅' : `${label} vakti 🕌`,
          body: (settings.showHadithInNotifications ?? true) ? GENTLE_LINES[m.key] || `${label} vakti girdi.` : `${label} ${isSunrise ? 'vakti girdi.' : 'namazı vakti girdi.'}`,
          sound: plan.sound,
          color: BRAND_ACCENT,
          priority: Notifications.AndroidNotificationPriority.MAX,
          interruptionLevel: 'timeSensitive',
          data: { kind: plan.kind, prayer: m.key, custom: plan.custom } satisfies NurNotificationData,
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: m.at, channelId: plan.channelId, delivery: CRITICAL_DELIVERY },
      });
      if (ok) {
        count++;
        keep.add(id);
        alarms[id] = m.at.getTime();
      }
    }
    await writeJSON(KEYS.alarms, alarms);

    // Namaz bitimi tahmini (~18 dk sonra) sessiz "Allah kabul etsin" + "Kıldım" düğmesi — ezanlardan sonra, kalan kotayla.
    // Vakti az önce giren namaz da dahildir; takipte zaten işaretlenmiş vakitler için kurulmaz.
    const tracker = await loadTracker();
    for (const m of flattenMoments(days)) {
      if (m.key === 'gunes') continue;
      const cfg = settings.prayerNotifs[m.key];
      const postAt = m.at.getTime() + 18 * 60000;
      if (!settings.prayedReminder || !cfg.enabled || !cfg.atTime || postAt <= minAt || postAt >= horizon || tracker.days[m.day.date]?.[m.key]) continue;
      later.push({
        identifier: kabulId(m.day.date, m.key),
        content: {
          title: `${NAMAZ_LABELS[m.key]} namazı · Allah kabul etsin 🤍`,
          body: 'Namazını kıldıysan "Kıldım" diyerek takibine ekle.',
          color: BRAND_ACCENT,
          categoryIdentifier: TRACK_CATEGORY_ID,
          data: { kind: 'kabul', prayer: m.key, date: m.day.date } satisfies NurNotificationData,
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: postAt, channelId: SILENT_CHANNEL_ID },
      });
    }
  }

  // Ramazan sessiz tebrikleri (Hayırlı İmsaklar / Hayırlı İftarlar) & Cuma mesajı
  const special: ScheduleInput[] = [];
  // Hicrî gün akşam ezanıyla değişir: yeni gün, takvimde ertesi günün hicrî tarihidir
  if (settings.hijriDayNotif) {
    for (let i = 0; i < Math.min(days.length - 1, SCHEDULE_DAYS); i++) {
      const at = toDate(days[i].date, days[i].times.aksam).getTime() + 2 * 60000;
      if (at <= minAt || at >= horizon) continue;
      const { day, monthName, year } = days[i + 1].hijri;
      special.push({
        content: {
          title: `${day} ${monthName} ${year}`,
          body: day === 1 ? `${monthName} ayı başladı. Hayırlara vesile olsun.` : 'Akşam ezanıyla yeni hicrî gün başladı.',
          color: BRAND_ACCENT,
          data: { kind: 'hijri' } satisfies NurNotificationData,
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: SILENT_CHANNEL_ID },
      });
    }
  }
  for (const d of settings.specialNotifs ? days.slice(0, SCHEDULE_DAYS) : []) {
    const isRamazan = d.hijri.month === 9;
    if (isRamazan) {
      const imsakAt = toDate(d.date, d.times.imsak).getTime();
      const iftarAt = toDate(d.date, d.times.aksam).getTime();
      if (imsakAt > minAt) {
        special.push({
          content: {
            title: 'Hayırlı Ramazanlar · Hayırlı İmsaklar 🌙',
            body: `Ramazan’ın ${d.hijri.day}. günü bereketle başlasın. Niyetiniz kabul olsun.`,
            color: BRAND_ACCENT,
            data: { kind: 'special' } satisfies NurNotificationData,
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: imsakAt, channelId: SILENT_CHANNEL_ID },
        });
      }
      if (iftarAt > minAt) {
        special.push({
          content: {
            title: 'Hayırlı İftarlar 🤲',
            body: 'Allah tuttuğunuz oruçları ve ettiğiniz duaları kabul etsin.',
            color: BRAND_ACCENT,
            data: { kind: 'special' } satisfies NurNotificationData,
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: iftarAt, channelId: SILENT_CHANNEL_ID },
        });
      }
    }
    const dayDate = toDate(d.date, '09:00');
    if (dayDate.getDay() === 5 && dayDate.getTime() > minAt) {
      special.push({
        content: {
          title: 'Hayırlı Cumalar 🕌',
          body: 'Cumanız mübarek, dualarınız kabul olsun. Dokun, sevdiklerine kart gönder.',
          color: BRAND_ACCENT,
          data: { kind: 'special', kart: 'cuma' } satisfies NurNotificationData,
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: dayDate.getTime(), channelId: SPECIAL_CHANNEL_ID },
      });
    }
  }

  // Kandil: bir akşam önce haber, günü gelince tebrik. Bayram ve diğer özel günler: günü gelince tebrik.
  try {
    const events = settings.specialNotifs ? await getUpcomingEvents(days[0]?.hijri.year) : [];
    for (const n of events.flatMap(specialDayMessages)) {
      if (n.at <= minAt || n.at >= horizon) continue;
      special.push({
        content: { title: n.title, body: n.body, color: BRAND_ACCENT, data: { kind: 'special', ...(n.kart ? { kart: n.kart } : {}) } satisfies NurNotificationData },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at, channelId: SPECIAL_CHANNEL_ID },
      });
    }
  } catch {
    // çevrimdışı
  }

  // Özel günler "kabul" mesajlarından önce; kotaya sığmayanlar sonraki yenilemede kurulur
  for (const req of [...special, ...later]) {
    if (count >= MAX_PENDING) break;
    // Sessiz tebriklerin de kimliği sabittir: tür + an
    const kind = (req.content.data as unknown as NurNotificationData).kind;
    const at = (req.trigger as { date: number }).date;
    const identifier = req.identifier ?? `nur-${kind}-${at}`;
    if (await safeSchedule({ ...req, identifier })) {
      count++;
      keep.add(identifier);
    }
  }
  await cancelStale(keep);

  lastSchedule = { at: Date.now(), exact, tz: new Date().getTimezoneOffset() };
  return count;
}

/** 5 sn sonra, seçilen vaktin (varsayılan: Akşam) kendi ayarlarıyla örnek bildirim gösterir. */
export async function sendTestNotification(settings: Settings, prayer: PrayerKey = 'aksam') {
  await ensureChannels();
  const cfg = settings.prayerNotifs[prayer];
  const plan = planFor(cfg, settings, 'at');
  const accent = notificationAccent(settings.accent, settings.appTheme);
  return Notifications.scheduleNotificationAsync({
    content: {
      title: `${APP_NAME} · ${PRAYER_LABELS[prayer]} test bildirimi`,
      body: 'Bildirim ayarların bu şekilde çalışacak. 🤍',
      sound: plan.sound,
      color: accent,
      data: { kind: plan.kind, prayer, custom: plan.custom } satisfies NurNotificationData,
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: plan.channelId },
  });
}

/** Gerçek ezan alarmının aynısını kısa süre sonraya kurar: uygulama kapatılıp telefon kilitlenerek denenebilir. */
export async function scheduleAdhanTrial(settings: Settings, seconds = 60): Promise<Date | null> {
  await ensureChannels();
  const plan = planFor({ ...settings.prayerNotifs.aksam, mode: 'ezan' }, settings, 'at');
  const at = new Date(Date.now() + seconds * 1000);
  const ok = await safeSchedule({
    identifier: TRIAL_ID,
    content: {
      title: 'Ezan denemesi 🕌',
      body: 'Bunu duyuyorsan ezan vaktinde de çalar.',
      sound: plan.sound,
      color: BRAND_ACCENT,
      priority: Notifications.AndroidNotificationPriority.MAX,
      data: { kind: plan.kind, custom: plan.custom } satisfies NurNotificationData,
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: plan.channelId, delivery: CRITICAL_DELIVERY },
  });
  return ok ? at : null;
}

/** Panelde bekleyen eski tebrik bildirimlerini (cuma, kandil, bayram) kaldırır: gün geçince anlamı kalmaz. */
export async function dismissOldGreetings(now = new Date()): Promise<void> {
  const shown = await Notifications.getPresentedNotificationsAsync();
  for (const n of shown) {
    const data = n.request.content.data as Partial<NurNotificationData> | null;
    // Android saniye, iOS milisaniye ya da saniye verebilir
    const at = new Date(n.date < 1e12 ? n.date * 1000 : n.date);
    if (data?.kind === 'special' && at.toDateString() !== now.toDateString()) await Notifications.dismissNotificationAsync(n.request.identifier);
  }
}
