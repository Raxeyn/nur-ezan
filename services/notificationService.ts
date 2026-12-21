import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { hidePrayerNotification, showPrayerNotification } from '@/modules/nur-widget';
import { PRAYER_LABELS, type PrayerKey } from '@/constants/prayers';
import { ADHAN_SOUNDS, ALERT_SOUNDS, getAlertSound, getSound, noVibrateChannelId, PRE_ALERT, type AdhanSound } from '@/constants/sounds';
import { ACCENTS, CUSTOM_THEMES } from '@/constants/theme';
import { ayetOfDay } from '@/data/ayetler';
import { getUpcomingEvents } from './eventsService';
import { flattenMoments, getCurrentAndNext, getTodayTimes, type DayTimes } from './prayerTimeService';
import type { PrayerNotif, Settings } from './settings';

export type NotificationKind = 'adhan' | 'vakit' | 'pre' | 'sticky' | 'kabul' | 'special';

export interface NurNotificationData extends Record<string, unknown> {
  kind: NotificationKind;
  prayer?: PrayerKey;
  /** Özel (kullanıcının eklediği) MP3 ezan: ön planda uygulama içinden çalınır */
  custom?: boolean;
}

const SCHEDULE_DAYS = 7;
const MAX_PENDING = Platform.OS === 'ios' ? 60 : 120;
const SILENT_CHANNEL_ID = 'nur-sessiz-v1';
/** Vakit bildirimi: ses yok, titreşim var / ses ve titreşim yok (sadece görsel) */
const VAKIT_SILENT_VIBRATE_CHANNEL_ID = 'vakit-sessiz-v1';
const VAKIT_VISUAL_CHANNEL_ID = 'vakit-gorsel-v1';
const STICKY_CHANNEL_ID = 'nur-sabit-vakit-v1';
const NOTIFICATION_DEFAULT_CHANNEL_ID = 'nur-bildirim-varsayilan-v1';
const STICKY_NOTIFICATION_ID = 'nur-sticky-prayer-bar';

const GENTLE_LINES: Record<PrayerKey, string> = {
  imsak: '“Bana dua edin, size icabet edeyim.” (Mü’min 40:60) · Güne bir secdeyle başla.',
  gunes: '',
  ogle: '“Kalpler ancak Allah’ı anmakla huzur bulur.” (Ra’d 13:28) · Kısa bir mola vakti.',
  ikindi: '“Namaz müminlere vakitli olarak farz kılınmıştır.” (Nisâ 4:103) · Rabbine yönel.',
  aksam: '“Rabbini hamd ile tesbih et ve secde edenlerden ol.” (Hicr 15:98) · Akşam vakti girdi. 🤍',
  yatsi: '“Kulun Rabbine en yakın olduğu an secde anıdır.” (Müslim) · Günü huzurla kapat.',
};

function getNotificationAccent(settings: Pick<Settings, 'accent' | 'appTheme'>): string {
  if (settings.accent && settings.accent !== 'otomatik' && settings.accent in ACCENTS) {
    return ACCENTS[settings.accent].dark.accent;
  }
  if (settings.appTheme && settings.appTheme !== 'vakit') {
    return CUSTOM_THEMES[settings.appTheme]?.accent ?? '#F5C26B';
  }
  return '#F5C26B';
}

function formatStickyGrid(t: DayTimes['times'], nextKey?: PrayerKey): string {
  const cell = (k: PrayerKey, label: string) => `${nextKey === k ? '▸ ' : ''}${label} ${t[k]}`;
  return `${cell('imsak', 'İmsak')}  ·  ${cell('gunes', 'Güneş')}  ·  ${cell('ogle', 'Öğle')}\n${cell('ikindi', 'İkindi')}  ·  ${cell('aksam', 'Akşam')}  ·  ${cell('yatsi', 'Yatsı')}`;
}

export async function ensureChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  for (const id of PRE_ALERT.legacyChannelIds) {
    await Notifications.deleteNotificationChannelAsync(id).catch(() => {});
  }
  for (const s of ADHAN_SOUNDS) {
    await Notifications.setNotificationChannelAsync(s.channelId, {
      name: `Ezan – ${s.label}`,
      description: 'Vakit girdiğinde ezan okur',
      importance: Notifications.AndroidImportance.MAX,
      sound: s.file,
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
      enableVibrate: false,
      lightColor: '#F5C26B',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      bypassDnd: false,
    });
  }
  await Notifications.setNotificationChannelAsync(PRE_ALERT.channelId, {
    name: 'Ezana 5 Dk Kala',
    description: 'Vakit girmeden 5 dakika önce kısa uyarı',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 200],
  });
  await Notifications.setNotificationChannelAsync(PRE_ALERT.noVibrateChannelId, {
    name: 'Ezana 5 Dk Kala (titreşimsiz)',
    description: 'Vakit girmeden 5 dakika önce kısa uyarı, titreşim yok',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    enableVibrate: false,
  });
  for (const a of ALERT_SOUNDS) {
    await Notifications.setNotificationChannelAsync(a.channelId, {
      name: `Uyarı – ${a.label}`,
      description: 'Vakitten 5 dakika önce seçili uyarı sesi çalar',
      importance: Notifications.AndroidImportance.HIGH,
      sound: a.file,
      vibrationPattern: [0, 200],
      lightColor: '#F5C26B',
    });
    await Notifications.setNotificationChannelAsync(noVibrateChannelId(a), {
      name: `Uyarı – ${a.label} (titreşimsiz)`,
      description: 'Vakitten 5 dakika önce seçili uyarı sesi, titreşim yok',
      importance: Notifications.AndroidImportance.HIGH,
      sound: a.file,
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
  await Notifications.setNotificationChannelAsync(NOTIFICATION_DEFAULT_CHANNEL_ID, {
    name: 'Vakit Bildirimi (Varsayılan Ses)',
    description: 'Seçilen genel sistem bildirim sesi',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 300, 200, 300],
    lightColor: '#B9A6FF',
  });
  await Notifications.setNotificationChannelAsync(STICKY_CHANNEL_ID, {
    name: 'Sabit Vakit Çubuğu',
    description: 'Bildirim panelinde günün tüm namaz vakitlerini sabit gösterir',
    importance: Notifications.AndroidImportance.LOW,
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

export async function requestNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const res = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return res.granted;
}

/**
 * Bildirim çubuğunda sabit vakit kartını (Image'daki gibi) tema rengiyle günceller / sabitler.
 */
export async function updateStickyPrayerBar(days: DayTimes[], settings: Settings, locationLabel: string): Promise<void> {
  if (!settings.stickyBarEnabled || days.length === 0) {
    if (Platform.OS === 'android') hidePrayerNotification();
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
  const accent = getNotificationAccent(settings);
  const style = settings.stickyBarStyle ?? 'detailed';
  const showHijri = settings.stickyShowHijri ?? true;

  const nextName = next ? PRAYER_LABELS[next.key] : 'İmsak';
  const nextTime = next ? t[next.key] : t.imsak;
  const diffMin = next ? Math.max(1, Math.round((next.at.getTime() - now.getTime()) / 60000)) : 0;
  const rem = diffMin >= 60 ? `${Math.floor(diffMin / 60)} sa ${diffMin % 60} dk` : `${diffMin} dk`;

  const title = next ? `${nextName} ${nextTime} · ${rem} kaldı` : `İmsak ${t.imsak}`;
  const hijriPart = `${today.hijri.day} ${today.hijri.monthName}`;
  const subtitle = showHijri ? `${hijriPart} · ${locationLabel}` : locationLabel;

  if (Platform.OS === 'android' && next) {
    await Notifications.dismissNotificationAsync(STICKY_NOTIFICATION_ID).catch(() => {});
    const startAt = getCurrentAndNext(days, new Date(next.at.getTime() - 1)).current?.at.getTime() ?? (next.at.getTime() - 3600000);
    const span = Math.max(1, next.at.getTime() - startAt);
    const progress = Math.round(((Date.now() - startAt) / span) * 1000);
    const nextIndex = ['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi'].indexOf(next.key);
    showPrayerNotification(nextName, nextTime, next.at.getTime() - Date.now(), locationLabel, showHijri ? hijriPart : '',
      [t.imsak, t.gunes, t.ogle, t.ikindi, t.aksam, t.yatsi].join(','), nextIndex, progress, accent);
    return;
  }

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
export function planFor(cfg: PrayerNotif, settings: Pick<Settings, 'adhanSound' | 'preAlertSound'>, stage: 'at' | 'pre'): NotifPlan {
  if (cfg.mode === 'gorsel' || (cfg.mode === 'sessiz' && !cfg.vibrate)) {
    return { channelId: VAKIT_VISUAL_CHANNEL_ID, sound: false, kind: stage === 'pre' ? 'pre' : 'vakit', custom: false };
  }
  if (cfg.mode === 'sessiz') {
    return { channelId: VAKIT_SILENT_VIBRATE_CHANNEL_ID, sound: false, kind: stage === 'pre' ? 'pre' : 'vakit', custom: false };
  }
  // Bildirim sesi modu: seçilen ses hem 5 dk önce hem de tam vakitte kullanılır.
  if (cfg.mode === 'bildirim') {
    const alertId = cfg.notificationSound && cfg.notificationSound !== 'varsayilan' ? cfg.notificationSound : (settings.preAlertSound ?? 'sistem');
    const alert = getAlertSound(alertId);
    if (alert) return { channelId: cfg.vibrate ? alert.channelId : noVibrateChannelId(alert), sound: alert.file, kind: stage === 'pre' ? 'pre' : 'vakit', custom: false };
    return { channelId: NOTIFICATION_DEFAULT_CHANNEL_ID, sound: 'default', kind: stage === 'pre' ? 'pre' : 'vakit', custom: false };
  }
  // Ezan sesi modu: 5 dk öncesi seçili uyarı sesi (veya sistem), tam vakitte seçili ezan MP3'ü
  if (stage === 'pre') {
    const alert = getAlertSound(settings.preAlertSound ?? 'sistem');
    if (alert) {
      return {
        channelId: cfg.vibrate ? alert.channelId : noVibrateChannelId(alert),
        sound: alert.file,
        kind: 'pre',
        custom: false,
      };
    }
    return { channelId: cfg.vibrate ? PRE_ALERT.channelId : PRE_ALERT.noVibrateChannelId, sound: 'default', kind: 'pre', custom: false };
  }
  const global = settings.adhanSound;
  const sound: AdhanSound = cfg.sound !== 'varsayilan' ? getSound(cfg.sound) : getSound(global === 'custom' ? 'istanbul' : global);
  return {
    channelId: cfg.vibrate ? sound.channelId : noVibrateChannelId(sound),
    sound: sound.file,
    kind: 'adhan',
    custom: cfg.sound === 'varsayilan' && global === 'custom',
  };
}

/**
 * Önümüzdeki 7 günün vakit bildirimlerini (her vakit için ayrı ayar: ezan/sessiz/görsel, tam vakit, 5 dk önce, titreşim),
 * namaz sonrası "Allah kabul etsin" ve Ramazan/Kandil/Cuma sessiz bildirimlerini kurar.
 */
export async function scheduleAll(days: DayTimes[], settings: Settings): Promise<number> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (days.length === 0) return 0;
  await ensureChannels();

  const now = Date.now();
  const horizon = now + SCHEDULE_DAYS * 86400000;
  let count = 0;

  if (settings.adhanEnabled) {
    const moments = flattenMoments(days).filter((m) => settings.prayerNotifs[m.key].enabled && m.at.getTime() > now && m.at.getTime() < horizon);

    for (const m of moments) {
      if (count >= MAX_PENDING - 12) break;
      const label = PRAYER_LABELS[m.key];
      const cfg = settings.prayerNotifs[m.key];
      const isSunrise = m.key === 'gunes';

      if (cfg.preAlert) {
        const pre = m.at.getTime() - 5 * 60000;
        if (pre > now) {
          const plan = planFor(cfg, settings, 'pre');
          await Notifications.scheduleNotificationAsync({
            content: {
              title: isSunrise ? 'Güneş doğmasına 5 dakika var' : `${label} ezanına 5 dakika var`,
              body: isSunrise ? 'Sabah namazını henüz kılmadıysan vakit daralıyor.' : 'Abdest almak için güzel bir an. 💧',
              sound: plan.sound,
              color: '#F5C26B',
              data: { kind: plan.kind, prayer: m.key } satisfies NurNotificationData,
            },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: pre, channelId: plan.channelId },
          });
          count++;
        }
      }

      if (!cfg.atTime) continue;
      const plan = planFor(cfg, settings, 'at');
      await Notifications.scheduleNotificationAsync({
        content: {
          title: isSunrise ? 'Güneş doğdu 🌅' : `${label} vakti 🕌`,
          body: (settings.showHadithInNotifications ?? true) ? GENTLE_LINES[m.key] || `${label} vakti girdi.` : `${label} ${isSunrise ? 'vakti girdi.' : 'namazı vakti girdi.'}`,
          sound: plan.sound,
          color: '#F5C26B',
          priority: Notifications.AndroidNotificationPriority.MAX,
          data: { kind: plan.kind, prayer: m.key, custom: plan.custom } satisfies NurNotificationData,
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: m.at, channelId: plan.channelId },
      });
      count++;

      // Namaz bitimi tahmini (~18 dk sonra) sessiz "Allah kabul etsin" mesajı
      const postAt = m.at.getTime() + 18 * 60000;
      if (!isSunrise && postAt < horizon && count < MAX_PENDING - 6) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `${label} namazı · Allah kabul etsin 🤍`,
            body: 'Namazını eda ettiysen Allah kabul etsin, gönlün huzurla dolsun.',
            color: '#F5C26B',
            data: { kind: 'kabul', prayer: m.key } satisfies NurNotificationData,
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: postAt, channelId: SILENT_CHANNEL_ID },
        });
        count++;
      }
    }
  }

  // Ramazan sessiz tebrikleri (Hayırlı İmsaklar / Hayırlı İftarlar) & Cuma mesajı
  for (const d of days.slice(0, SCHEDULE_DAYS)) {
    if (count >= MAX_PENDING - 4) break;
    const isRamazan = d.hijri.month === 9;
    if (isRamazan) {
      const imsakAt = new Date(`${d.date}T${d.times.imsak}:00`).getTime();
      const iftarAt = new Date(`${d.date}T${d.times.aksam}:00`).getTime();
      if (imsakAt > now) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Hayırlı Ramazanlar · Hayırlı İmsaklar 🌙',
            body: `Ramazan’ın ${d.hijri.day}. günü bereketle başlasın. Niyetiniz kabul olsun.`,
            color: '#F5C26B',
            data: { kind: 'special' } satisfies NurNotificationData,
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: imsakAt, channelId: SILENT_CHANNEL_ID },
        });
        count++;
      }
      if (iftarAt > now) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Hayırlı İftarlar 🤲',
            body: 'Allah tuttuğunuz oruçları ve ettiğiniz duaları kabul etsin.',
            color: '#F5C26B',
            data: { kind: 'special' } satisfies NurNotificationData,
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: iftarAt, channelId: SILENT_CHANNEL_ID },
        });
        count++;
      }
    }
    const dayDate = new Date(`${d.date}T09:00:00`);
    if (dayDate.getDay() === 5 && dayDate.getTime() > now) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Hayırlı Cumalar 🕌',
          body: 'Cumanız mübarek olsun. Salavat ve dualarla bereketli bir gün dileriz.',
          color: '#F5C26B',
          data: { kind: 'special' } satisfies NurNotificationData,
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: dayDate.getTime(), channelId: SILENT_CHANNEL_ID },
      });
      count++;
    }
  }

  // Yaklaşan Kandil, Bayram ve Özel Günler için sessiz tebrik bildirimi
  try {
    const events = await getUpcomingEvents(days[0]?.hijri.year);
    for (const ev of events) {
      if (count >= MAX_PENDING) break;
      const evAt = new Date(`${ev.date}T09:30:00`).getTime();
      if (evAt > now && evAt < horizon) {
        const msg =
          ev.kind === 'kandil'
            ? `Hayırlı Kandiller · ${ev.name} 🕌 Bu mübarek gecede dualarınız kabul olsun.`
            : ev.kind === 'bayram'
              ? `Hayırlı Bayramlar · ${ev.name} 🌙 Sevdiklerinizle huzurlu bir bayram dileriz.`
              : `${ev.name} Mübarek Olsun 🤍 Hayırlara vesile olsun.`;
        await Notifications.scheduleNotificationAsync({
          content: {
            title: ev.name,
            body: msg,
            color: '#F5C26B',
            data: { kind: 'special' } satisfies NurNotificationData,
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: evAt, channelId: SILENT_CHANNEL_ID },
        });
        count++;
      }
    }
  } catch {
    // çevrimdışı
  }

  return count;
}

/** 5 sn sonra, seçilen vaktin (varsayılan: Akşam) kendi ayarlarıyla örnek bildirim gösterir. */
export async function sendTestNotification(settings: Settings, prayer: PrayerKey = 'aksam') {
  await ensureChannels();
  const cfg = settings.prayerNotifs[prayer];
  const plan = planFor(cfg, settings, 'at');
  const accent = getNotificationAccent(settings);
  return Notifications.scheduleNotificationAsync({
    content: {
      title: `${settings.appName} · ${PRAYER_LABELS[prayer]} test bildirimi`,
      body: 'Bildirim ayarların bu şekilde çalışacak. 🤍',
      sound: plan.sound,
      color: accent,
      data: { kind: plan.kind, prayer, custom: plan.custom } satisfies NurNotificationData,
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: plan.channelId },
  });
}
