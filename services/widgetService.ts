import { ayetOfDay } from '@/data/ayetler';
import { DUALAR } from '@/data/dualar';
import { PRAYER_LABELS } from '@/constants/prayers';
import { flattenMoments, type DayTimes, ymd } from './prayerTimeService';
import { KEYS, writeJSON } from './storage';

/**
 * Ana ekran widget'ları için veri (Namaz Vakitleri, Günün Ayeti, Hicrî Takvim, Günlük Dua).
 * Android widget'ları bu JSON'u AsyncStorage veritabanından ("nur.widget") okur.
 */
export interface WidgetPayload {
  updatedAt: number;
  appName: string;
  location: string;
  moments: { key: string; label: string; at: number }[];
  ayet: { arabic: string; meaning: string; ref: string };
  hijri: { date: string; gregorian: string; event: string };
  dua: { title: string; arabic: string; meaning: string; ref: string };
}

export async function syncWidgetData(days: DayTimes[], appName: string, location: string): Promise<void> {
  const now = Date.now();
  const todayStr = ymd(new Date());
  const today = days.find((d) => d.date === todayStr) ?? days[0];
  const moments = flattenMoments(days)
    .filter((m) => m.key !== 'gunes' && m.at.getTime() > now - 3600000)
    .slice(0, 12)
    .map((m) => ({ key: m.key, label: PRAYER_LABELS[m.key], at: m.at.getTime() }));

  const dayIndex = Math.floor(now / 86400000) % DUALAR.length;
  const d = DUALAR[dayIndex];

  const hijri = today
    ? {
        date: `${today.hijri.day} ${today.hijri.monthName} ${today.hijri.year}`,
        gregorian: new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' }).format(new Date()),
        event: today.hijri.month === 9 ? `Ramazan’ın ${today.hijri.day}. günü` : `${location} · Bereketli günler`,
      }
    : {
        date: 'Hicrî Takvim',
        gregorian: new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' }).format(new Date()),
        event: location,
      };

  const payload: WidgetPayload = {
    updatedAt: now,
    appName,
    location,
    moments,
    ayet: ayetOfDay(),
    hijri,
    dua: {
      title: `GÜNÜN DUASI · ${d.baslik.toLocaleUpperCase('tr-TR')}`,
      arabic: d.arabic,
      meaning: d.anlam,
      ref: d.kaynak ?? 'NÛR',
    },
  };
  await writeJSON(KEYS.widget, payload);
}
