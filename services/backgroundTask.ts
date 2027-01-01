import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { scheduleAll } from './notificationService';
import { applyOffsets, cacheNeedsRefresh, fetchAndCache30Days, loadCache } from './prayerTimeService';
import { normalizeSettings, type Settings } from './settings';
import { KEYS, readJSON } from './storage';
import { checkUpdatesInBackground } from './updateService';
import { syncWidgetData } from './widgetService';

export const REFRESH_TASK = 'nur-daily-refresh';

/** Günde ~1-2 kez: vakitleri tazele, bildirimleri ve widget verisini yeniden kur, güncelleme varsa haber ver. */
TaskManager.defineTask(REFRESH_TASK, async () => {
  try {
    const settings = normalizeSettings(await readJSON<Partial<Settings>>(KEYS.settings));
    let cache = await loadCache();
    if (cache && cacheNeedsRefresh(cache)) {
      try {
        cache = await fetchAndCache30Days(cache.location);
      } catch {
        // çevrimdışı — eldeki önbellekle devam
      }
    }
    if (cache) {
      const days = applyOffsets(cache.days, settings.timeOffsets);
      await scheduleAll(days, settings);
      await syncWidgetData(days, settings, cache.location.label);
    }
    // Güncelleme kontrolü başarısız olsa da vakit/bildirim yenilemesi başarılı sayılır
    if (settings.autoUpdateCheck) await checkUpdatesInBackground().catch(() => {});
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function registerBackgroundRefresh(): Promise<void> {
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) return;
    const registered = await TaskManager.isTaskRegisteredAsync(REFRESH_TASK);
    if (!registered) await BackgroundTask.registerTaskAsync(REFRESH_TASK, { minimumInterval: 12 * 60 });
  } catch {
    // Expo Go / desteklenmeyen ortam
  }
}
