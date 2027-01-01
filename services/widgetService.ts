import { APP_NAME } from '@/constants/app';
import { refreshLockOverlay, refreshWidgets } from '@/modules/nur-widget';
import { ayetOfDay } from '@/data/ayetler';
import { duaOfDay } from '@/data/dualar';
import { esmaOfDay } from '@/data/esma';
import { PRAYER_LABELS, type PrayerKey } from '@/constants/prayers';
import { notificationAccent } from '@/constants/theme';
import { cachedEvents, type ReligiousEvent } from './eventsService';
import { flattenMoments, type DayTimes, ymd } from './prayerTimeService';
import type { Settings } from './settings';
import { KEYS, writeJSON } from './storage';
import { resolveWidgetStyle, type WidgetStylePayload } from './widgetStyle';

/**
 * Ana ekran widget'ları için veri ve bildirim kartı.
 * Android kodu (NurModelReader.java) bu JSON'u AsyncStorage veritabanından ("nur.widget") okur.
 */
interface WidgetDayContent {
  /** YYYY-MM-DD (yerel) */
  date: string;
  /** O günün vakit saatleri ("HH:MM") — "tüm vakitleri göster" modunda kullanılır */
  times?: Record<PrayerKey, string>;
  ayet: { arabic: string; meaning: string; ref: string };
  hijri: { date: string; day: string; month: string; year: string; gregorian: string; weekday: string; /** Yaklaşan mübarek gün */ holy: string; holyDays: number };
  dua: { title: string; arabic: string; meaning: string; ref: string };
  esma: { arabic: string; name: string; meaning: string };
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
  /** Kilit ekranı duvar kâğıdındaki kart (NurPaper.java okur) */
  paper: Settings['paper'];
  /** Widget görünümü (Widget Düzenleme ekranı) */
  style: WidgetStylePayload;
  ayet: WidgetDayContent['ayet'];
  dua: WidgetDayContent['dua'];
  esma: WidgetDayContent['esma'];
  /**
   * Önümüzdeki günlerin ayet / hicrî tarih / dua içeriği. Widget'lar yalnızca vakit geçişinde yenilendiği için,
   * uygulama açılmasa bile o günün içeriğini buradan seçer.
   */
  daily: WidgetDayContent[];
}

/** Uygulama uzun süre açılmasa da widget ve bildirim kartı bu kadar gün doğru kalır */
const DAILY_COUNT = 14;
const GREGORIAN_FMT = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });

const WEEKDAY_FMT = new Intl.DateTimeFormat('tr-TR', { weekday: 'long' });

function dayContent(date: Date, day: DayTimes | undefined, events: ReligiousEvent[]): WidgetDayContent {
  const d = duaOfDay(date);
  const e = esmaOfDay(date);
  const key = ymd(date);
  const holy = events.find((x) => x.date >= key);
  return {
    date: key,
    times: day?.times,
    ayet: ayetOfDay(date),
    hijri: {
      date: day ? `${day.hijri.day} ${day.hijri.monthName} ${day.hijri.year}` : '',
      day: day ? String(day.hijri.day) : '',
      month: day?.hijri.monthName ?? '',
      year: day ? String(day.hijri.year) : '',
      gregorian: GREGORIAN_FMT.format(date),
      weekday: WEEKDAY_FMT.format(date),
      holy: holy?.name ?? '',
      holyDays: holy ? Math.round((Date.parse(holy.date) - Date.parse(key)) / 86400000) : 0,
    },
    dua: { title: d.baslik, arabic: d.arabic, meaning: d.anlam, ref: d.kaynak ?? '' },
    esma: { arabic: e.arabic, name: e.name, meaning: e.meaning },
  };
}

/** Widget verisini yazar; ana ekrandaki widget'lar, bildirim kartı ve kilit ekranı hemen yeniden çizilir. */
export async function syncWidgetData(days: DayTimes[], settings: Settings, location: string): Promise<void> {
  const now = Date.now();
  const moments = flattenMoments(days)
    .filter((m) => m.key !== 'gunes' && m.at.getTime() > now - 3600000)
    .slice(0, 70)
    .map((m) => ({ key: m.key, label: PRAYER_LABELS[m.key], at: m.at.getTime() }));

  const events = await cachedEvents();
  const daily = Array.from({ length: DAILY_COUNT }, (_, i) => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + i);
    return dayContent(date, days.find((d) => d.date === ymd(date)), events);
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
    paper: settings.paper,
    style: resolveWidgetStyle(settings),
    ayet: todayContent.ayet,
    dua: todayContent.dua,
    esma: todayContent.esma,
    daily,
  };
  await writeJSON(KEYS.widget, payload);
  // Yazma bitmeden çağrılmaz: yerel kod aynı kaydı okur
  refreshWidgets();
  refreshLockOverlay();
}
