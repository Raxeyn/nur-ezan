import { APP_NAME } from '@/constants/app';
import { refreshLockOverlay, refreshPrayerNotification, refreshWidgets } from '@/modules/nur-widget';
import { ayetOfDay } from '@/data/ayetler';
import { duaOfDay } from '@/data/dualar';
import { PRAYER_LABELS, type PrayerKey } from '@/constants/prayers';
import { ACCENTS, notificationAccent } from '@/constants/theme';
import { flattenMoments, type DayTimes, ymd } from './prayerTimeService';
import type { Settings } from './settings';
import { KEYS, writeJSON } from './storage';
import { resolveWidgetStyle, type WidgetStylePayload } from './widgetStyle';

/**
 * Ana ekran widget'ları için veri (Namaz Vakitleri, Günün Ayeti, Hicrî Takvim, Günlük Dua).
 * Android widget'ları bu JSON'u AsyncStorage veritabanından ("nur.widget") okur.
 */
interface WidgetDayContent {
  /** YYYY-MM-DD (yerel) */
  date: string;
  /** O günün vakit saatleri ("HH:MM") — "tüm vakitleri göster" modunda kullanılır */
  times?: Record<PrayerKey, string>;
  ayet: { arabic: string; meaning: string; ref: string };
  hijri: { date: string; gregorian: string; event: string };
  dua: { title: string; arabic: string; meaning: string; ref: string };
}

export interface WidgetPayload {
  updatedAt: number;
  appName: string;
  location: string;
  moments: { key: string; label: string; at: number }[];
  /** Bildirim panelindeki vakit kartı (NurPrayerNotification.java okur) */
  sticky: { enabled: boolean; accent: string; showHijri: boolean; style: Settings['stickyBarStyle'] };
  /** Gerçek kilit ekranındaki vakit çubuğu (NurLockOverlayService.java okur) */
  lock: Settings['lockScreen'];
  /** Widget görünümü (Widget Düzenleme ekranı) */
  style: WidgetStylePayload;
  ayet: { arabic: string; meaning: string; ref: string };
  hijri: { date: string; gregorian: string; event: string };
  dua: { title: string; arabic: string; meaning: string; ref: string };
  /**
   * Önümüzdeki günlerin ayet / hicrî tarih / dua içeriği. Widget'lar yalnızca vakit geçişinde yenilendiği için,
   * uygulama açılmasa bile o günün içeriğini buradan seçer.
   */
  daily: WidgetDayContent[];
}

/** Uygulama uzun süre açılmasa da widget ve bildirim kartı bu kadar gün doğru kalır */
const DAILY_COUNT = 14;
const GREGORIAN_FMT = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });

function dayContent(date: Date, day: DayTimes | undefined, location: string): WidgetDayContent {
  const d = duaOfDay(date);
  return {
    date: ymd(date),
    times: day?.times,
    ayet: ayetOfDay(date),
    hijri: day
      ? {
          date: `${day.hijri.day} ${day.hijri.monthName} ${day.hijri.year}`,
          gregorian: GREGORIAN_FMT.format(date),
          event: day.hijri.month === 9 ? `Ramazan’ın ${day.hijri.day}. günü` : `${location} · Bereketli günler`,
        }
      : { date: 'Hicrî Takvim', gregorian: GREGORIAN_FMT.format(date), event: location },
    dua: {
      title: `GÜNÜN DUASI · ${d.baslik.toLocaleUpperCase('tr-TR')}`,
      arabic: d.arabic,
      meaning: d.anlam,
      ref: d.kaynak ?? 'Taha',
    },
  };
}

/** Widget vurgu rengi: kullanıcının seçtiği vurgu, 'otomatik' ise altın. */
export function widgetAccent(settings: Pick<Settings, 'accent'>): string {
  return settings.accent !== 'otomatik' && ACCENTS[settings.accent] ? ACCENTS[settings.accent].dark.accent : '#F5C26B';
}

/**
 * Widget verisini yazar. `refresh` true ise (ayarlar değişti) ana ekrandaki widget'lar anında yeniden çizilir;
 * aksi halde widget'lar yalnızca bir sonraki vakit geçişinde güncellenir.
 */
export async function syncWidgetData(days: DayTimes[], settings: Settings, location: string, refresh = false): Promise<void> {
  const now = Date.now();
  const moments = flattenMoments(days)
    .filter((m) => m.key !== 'gunes' && m.at.getTime() > now - 3600000)
    .slice(0, 70)
    .map((m) => ({ key: m.key, label: PRAYER_LABELS[m.key], at: m.at.getTime() }));

  const daily = Array.from({ length: DAILY_COUNT }, (_, i) => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + i);
    return dayContent(date, days.find((d) => d.date === ymd(date)), location);
  });
  const todayContent = daily[0];

  const payload: WidgetPayload = {
    updatedAt: now,
    appName: APP_NAME,
    location,
    moments,
    sticky: {
      enabled: settings.stickyBarEnabled,
      accent: notificationAccent(settings.accent, settings.appTheme),
      showHijri: settings.stickyShowHijri,
      style: settings.stickyBarStyle,
    },
    lock: settings.lockScreen,
    style: resolveWidgetStyle(settings.widget, widgetAccent(settings)),
    ayet: todayContent.ayet,
    hijri: todayContent.hijri,
    dua: todayContent.dua,
    daily,
  };
  await writeJSON(KEYS.widget, payload);
  if (refresh) refreshWidgets();
  // Yazma bitmeden çağrılmaz: bildirim aynı kaydı okur
  refreshPrayerNotification();
  refreshLockOverlay();
}
