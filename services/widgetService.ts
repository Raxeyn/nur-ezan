import { ayetOfDay } from '@/data/ayetler';
import { PRAYER_LABELS } from '@/constants/prayers';
import { flattenMoments, type DayTimes } from './prayerTimeService';
import { KEYS, writeJSON } from './storage';

/**
 * Ana ekran widget'ları için veri. Android widget'ı bu JSON'u AsyncStorage
 * veritabanından (RKStorage / catalystLocalStorage, anahtar "nur.widget") okur.
 * iOS widget'ı için aynı JSON App Group UserDefaults'a yazılmalıdır (bkz. widgets/ios/README.md).
 */
export interface WidgetPayload {
  updatedAt: number;
  appName: string;
  location: string;
  moments: { key: string; label: string; at: number }[];
  ayet: { arabic: string; meaning: string; ref: string };
}

export async function syncWidgetData(days: DayTimes[], appName: string, location: string): Promise<void> {
  const now = Date.now();
  const moments = flattenMoments(days)
    .filter((m) => m.key !== 'gunes' && m.at.getTime() > now - 3600000)
    .slice(0, 12)
    .map((m) => ({ key: m.key, label: PRAYER_LABELS[m.key], at: m.at.getTime() }));
  const payload: WidgetPayload = { updatedAt: now, appName, location, moments, ayet: ayetOfDay() };
  await writeJSON(KEYS.widget, payload);
}
