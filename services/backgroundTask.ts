import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { scheduleAll } from './notificationService';
import { cacheNeedsRefresh, fetchAndCache30Days, loadCache } from './prayerTimeService';
import { DEFAULT_SETTINGS, type Settings } from './settings';
import { KEYS, readJSON } from './storage';
import { syncWidgetData } from './widgetService';

export const REFRESH_TASK = 'nur-daily-refresh';

/** Günde ~1-2 kez: vakitleri tazele, bildirimleri ve widget verisini yeniden kur. */
TaskManager.defineTask(REFRESH_TASK, async () => {
  try {
    const settings = { ...DEFAULT_SETTINGS, ...(await readJSON<Settings>(KEYS.settings)) };
    let cache = await loadCache();
    if (cache && cacheNeedsRefresh(cache)) {
      try {
        cache = await fetchAndCache30Days(cache.location);
      } catch {
        // çevrimdışı — eldeki önbellekle devam
      }
    }
    if (cache) {
      await scheduleAll(cache.days, settings);
      await syncWidgetData(cache.days, settings.appName, cache.location.label);
    }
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
