import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { ADHAN_PRAYERS, PRAYER_LABELS, type PrayerKey } from '@/constants/prayers';
import { ADHAN_SOUNDS, getSound, PRE_ALERT } from '@/constants/sounds';
import { flattenMoments, type DayTimes } from './prayerTimeService';
import type { Settings } from './settings';

export type NotificationKind = 'adhan' | 'pre';

export interface NurNotificationData extends Record<string, unknown> {
  kind: NotificationKind;
  prayer: PrayerKey;
}

const SCHEDULE_DAYS = 7;
/** iOS en fazla 64 bekleyen bildirime izin verir */
const MAX_PENDING = Platform.OS === 'ios' ? 60 : 120;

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
  // Kanal sesi oluşturulduktan sonra değiştirilemez; her ses için ayrı kanal kullanılır.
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
    sound: PRE_ALERT.file,
    vibrationPattern: [0, 200],
  });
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
 * Önümüzdeki 7 günün ezan (ve isteğe bağlı 5 dk önce) bildirimlerini kurar.
 * Uygulama her açıldığında ve günlük arka plan görevinde yeniden çağrılır.
 */
export async function scheduleAll(days: DayTimes[], settings: Settings): Promise<number> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!settings.adhanEnabled || days.length === 0) return 0;
  await ensureChannels();

  const now = Date.now();
  const horizon = now + SCHEDULE_DAYS * 86400000;
  // Özel ses arka planda kanal sesi olamaz; arka planda İstanbul makamına düşer, ön planda özel ses çalınır.
  const sound = getSound(settings.adhanSound === 'custom' ? 'istanbul' : settings.adhanSound);

  const moments = flattenMoments(days).filter(
    (m) =>
      ADHAN_PRAYERS.includes(m.key) &&
      settings.prayerToggles[m.key as keyof Settings['prayerToggles']] &&
      m.at.getTime() > now &&
      m.at.getTime() < horizon,
  );

  let count = 0;
  for (const m of moments) {
    if (count >= MAX_PENDING) break;
    const label = PRAYER_LABELS[m.key];
    if (settings.preAlert5) {
      const pre = m.at.getTime() - 5 * 60000;
      if (pre > now) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `${label} ezanına 5 dakika var`,
            body: 'Abdest almak için güzel bir an. 💧',
            sound: PRE_ALERT.file,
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
        priority: Notifications.AndroidNotificationPriority.MAX,
        data: { kind: 'adhan', prayer: m.key } satisfies NurNotificationData,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: m.at, channelId: sound.channelId },
    });
    count++;
  }
  return count;
}

export function sendTestNotification(settings: Settings) {
  const sound = getSound(settings.adhanSound === 'custom' ? 'istanbul' : settings.adhanSound);
  return Notifications.scheduleNotificationAsync({
    content: { title: 'NÛR test bildirimi', body: 'Ezan bildirimleri çalışıyor. 🤍', sound: sound.file, data: { kind: 'adhan', prayer: 'aksam' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: sound.channelId },
  });
}
