import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { ADHAN_PRAYERS, PRAYER_LABELS, type PrayerKey } from '@/constants/prayers';
import { ADHAN_SOUNDS, getSound, PRE_ALERT } from '@/constants/sounds';
import { getUpcomingEvents } from './eventsService';
import { flattenMoments, getCurrentAndNext, getTodayTimes, type DayTimes } from './prayerTimeService';
import type { Settings } from './settings';

export type NotificationKind = 'adhan' | 'pre' | 'sticky' | 'kabul' | 'special';

export interface NurNotificationData extends Record<string, unknown> {
  kind: NotificationKind;
  prayer?: PrayerKey;
}

const SCHEDULE_DAYS = 7;
const MAX_PENDING = Platform.OS === 'ios' ? 60 : 120;
const SILENT_CHANNEL_ID = 'nur-sessiz-v1';
const STICKY_CHANNEL_ID = 'nur-sabit-vakit-v1';
const STICKY_NOTIFICATION_ID = 'nur-sticky-prayer-bar';

const GENTLE_LINES: Record<PrayerKey, string> = {
  imsak: '“Bana dua edin, size icabet edeyim.” (Mü’min 40:60) · Güne bir secdeyle başla.',
  gunes: '',
  ogle: '“Kalpler ancak Allah’ı anmakla huzur bulur.” (Ra’d 13:28) · Kısa bir mola vakti.',
  ikindi: '“Namaz müminlere vakitli olarak farz kılınmıştır.” (Nisâ 4:103) · Rabbine yönel.',
  aksam: '“Rabbini hamd ile tesbih et ve secde edenlerden ol.” (Hicr 15:98) · Akşam vakti girdi. 🤍',
  yatsi: '“Kulun Rabbine en yakın olduğu an secde anıdır.” (Müslim) · Günü huzurla kapat.',
};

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
  }
  await Notifications.setNotificationChannelAsync(PRE_ALERT.channelId, {
    name: 'Ezana 5 Dk Kala',
    description: 'Vakit girmeden 5 dakika önce kısa uyarı',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 200],
  });
  await Notifications.setNotificationChannelAsync(SILENT_CHANNEL_ID, {
    name: 'Manevî Hatırlatmalar (Sessiz)',
    description: 'Ramazan, Kandil, Cuma ve namaz sonrası sessiz tebrikler',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: null,
    enableVibrate: false,
    lightColor: '#F5C26B',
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
  const nextLabel = next ? `${PRAYER_LABELS[next.key]}: ${t[next.key]}` : `İmsak: ${t.imsak}`;
  const diffMin = next ? Math.max(1, Math.round((next.at.getTime() - now.getTime()) / 60000)) : 0;
  const rem = diffMin >= 60 ? `${Math.floor(diffMin / 60)} sa ${diffMin % 60} dk` : `${diffMin} dk`;

  await Notifications.scheduleNotificationAsync({
    identifier: STICKY_NOTIFICATION_ID,
    content: {
      title: `${settings.appName} · ${nextLabel}${next ? ` (${rem} kaldı)` : ''}`,
      subtitle: `${locationLabel} · ${today.hijri.day} ${today.hijri.monthName}`,
      body: `İmsak ${t.imsak} · Güneş ${t.gunes} · Öğle ${t.ogle} · İkindi ${t.ikindi} · Akşam ${t.aksam} · Yatsı ${t.yatsi}`,
      sticky: true,
      autoDismiss: false,
      color: '#F5C26B',
      data: { kind: 'sticky' } satisfies NurNotificationData,
    },
    trigger: Platform.OS === 'android' ? { channelId: STICKY_CHANNEL_ID } : null,
  });
}

/**
 * Önümüzdeki 7 günün ezan, 5 dk ön uyarı, namaz sonrası "Allah kabul etsin"
 * ve Ramazan/Kandil/Cuma sessiz bildirimlerini kurar.
 */
export async function scheduleAll(days: DayTimes[], settings: Settings): Promise<number> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (days.length === 0) return 0;
  await ensureChannels();

  const now = Date.now();
  const horizon = now + SCHEDULE_DAYS * 86400000;
  const sound = getSound(settings.adhanSound === 'custom' ? 'istanbul' : settings.adhanSound);
  let count = 0;

  if (settings.adhanEnabled) {
    const moments = flattenMoments(days).filter(
      (m) =>
        ADHAN_PRAYERS.includes(m.key) &&
        settings.prayerToggles[m.key as keyof Settings['prayerToggles']] &&
        m.at.getTime() > now &&
        m.at.getTime() < horizon,
    );

    for (const m of moments) {
      if (count >= MAX_PENDING - 12) break;
      const label = PRAYER_LABELS[m.key];

      if (settings.preAlert5) {
        const pre = m.at.getTime() - 5 * 60000;
        if (pre > now) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: `${label} ezanına 5 dakika var`,
              body: 'Abdest almak için güzel bir an. 💧',
              sound: 'default',
              color: '#F5C26B',
              data: { kind: 'pre', prayer: m.key } satisfies NurNotificationData,
            },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: pre, channelId: PRE_ALERT.channelId },
          });
          count++;
        }
      }

      await Notifications.scheduleNotificationAsync({
        content: {
          title: `${label} vakti 🕌`,
          body: (settings.showHadithInNotifications ?? true) ? GENTLE_LINES[m.key] : `${label} namazı vakti girdi.`,
          sound: sound.file,
          color: '#F5C26B',
          priority: Notifications.AndroidNotificationPriority.MAX,
          data: { kind: 'adhan', prayer: m.key } satisfies NurNotificationData,
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: m.at, channelId: sound.channelId },
      });
      count++;

      // Namaz bitimi tahmini (~18 dk sonra) sessiz "Allah kabul etsin" mesajı
      const postAt = m.at.getTime() + 18 * 60000;
      if (postAt < horizon && count < MAX_PENDING - 6) {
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

export function sendTestNotification(settings: Settings) {
  const sound = getSound(settings.adhanSound === 'custom' ? 'istanbul' : settings.adhanSound);
  return Notifications.scheduleNotificationAsync({
    content: {
      title: `${settings.appName} test bildirimi`,
      body: 'Ezan bildirimleri çalışıyor. 🤍',
      sound: sound.file,
      color: '#F5C26B',
      data: { kind: 'adhan', prayer: 'aksam' },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: sound.channelId },
  });
}
