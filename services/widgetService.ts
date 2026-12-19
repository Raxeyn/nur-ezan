import { ayetOfDay } from '@/data/ayetler';
import { DUALAR } from '@/data/dualar';
import { PRAYER_LABELS } from '@/constants/prayers';
import { flattenMoments, type DayTimes, ymd } from './prayerTimeService';
import { KEYS, writeJSON } from './storage';

/**
 * Ana ekran widget'ları için veri (Namaz Vakitleri, Günün Ayeti, Hicrî Takvim, Günlük Dua).
 * Android widget'ları bu JSON'u AsyncStorage veritabanından ("nur.widget") okur.
 */
interface WidgetDayContent {
  /** YYYY-MM-DD (yerel) */
  date: string;
  ayet: { arabic: string; meaning: string; ref: string };
  hijri: { date: string; gregorian: string; event: string };
  dua: { title: string; arabic: string; meaning: string; ref: string };
}

export interface WidgetPayload {
  updatedAt: number;
  appName: string;
  location: string;
  moments: { key: string; label: string; at: number }[];
  ayet: { arabic: string; meaning: string; ref: string };
  hijri: { date: string; gregorian: string; event: string };
  dua: { title: string; arabic: string; meaning: string; ref: string };
  /**
   * Önümüzdeki günlerin ayet / hicrî tarih / dua içeriği. Widget'lar yalnızca vakit geçişinde yenilendiği için,
   * uygulama açılmasa bile o günün içeriğini buradan seçer.
   */
  daily: WidgetDayContent[];
}

const DAILY_COUNT = 7;
const GREGORIAN_FMT = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });

function dayContent(date: Date, day: DayTimes | undefined, location: string): WidgetDayContent {
  const d = DUALAR[Math.floor(date.getTime() / 86400000) % DUALAR.length];
  return {
    date: ymd(date),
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
      ref: d.kaynak ?? 'NÛR',
    },
  };
}

export async function syncWidgetData(days: DayTimes[], appName: string, location: string): Promise<void> {
  const now = Date.now();
  const moments = flattenMoments(days)
    .filter((m) => m.key !== 'gunes' && m.at.getTime() > now - 3600000)
    .slice(0, 36)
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
    appName,
    location,
    moments,
    ayet: todayContent.ayet,
    hijri: todayContent.hijri,
    dua: todayContent.dua,
    daily,
  };
  await writeJSON(KEYS.widget, payload);
}
