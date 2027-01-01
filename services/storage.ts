import AsyncStorage from '@react-native-async-storage/async-storage';
import { logWarn } from './http';

export const KEYS = {
  settings: 'nur.settings.v1',
  prayerCache: 'nur.prayer.cache.v1',
  zikir: 'nur.zikir.v1',
  tracker: 'nur.tracker.v1',
  progress: 'nur.progress.v1',
  weather: 'nur.weather.v1',
  quranLast: 'nur.quran.last.v1',
  mushaf: 'nur.quran.mushaf.v1',
  esma: 'nur.esma.v1',
  hatim: 'nur.hatim.v1',
  kazaPlan: 'nur.kaza.plan.v1',
  elifba: 'nur.elifba.v1',
  radio: 'nur.radio.stations.v3',
  radioFavorites: 'nur.radio.favorites.v1',
  events: 'nur.events.v1',
  /** Kurulan ezan/uyarı alarmları: kimlik → an (aynı vakit ikinci kez okunmasın) */
  alarms: 'nur.notif.alarms.v1',
  widget: 'nur.widget',
  lastApkCheck: 'nur.update.lastApkCheck',
  notifiedUpdate: 'nur.update.notified',
  seenTabs: 'nur.ui.seenTabs',
  lastExactAlarmPrompt: 'nur.notif.lastExactAlarmPrompt',
} as const;

export async function readJSON<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function writeJSON(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    logWarn('depo', e);
  }
}
