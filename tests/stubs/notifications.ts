type Req = { identifier?: string; content: { title: string; data: Record<string, unknown> }; trigger: { date: number | Date } };
export const scheduled: Req[] = [];
export const SchedulableTriggerInputTypes = { DATE: 'date', TIME_INTERVAL: 'timeInterval' };
const names = new Proxy({} as Record<string, string>, { get: (_, k) => String(k) });
export const AndroidImportance = names;
export const AndroidAudioUsage = names;
export const AndroidAudioContentType = names;
export const AndroidNotificationVisibility = names;
export const AndroidNotificationPriority = names;
export const cancelAllScheduledNotificationsAsync = async () => void (scheduled.length = 0);
export const scheduleNotificationAsync = async (r: Req) => {
  const i = scheduled.findIndex((x) => x.identifier && x.identifier === r.identifier);
  if (i >= 0) scheduled[i] = r;
  else scheduled.push(r);
};
export const getAllScheduledNotificationsAsync = async () => scheduled.map((r) => ({ identifier: r.identifier ?? '' }));
export const getPermissionsAsync = async () => ({ granted: true });
export const getExactAlarmPermissionsAsync = async () => ({ granted: true });
const noop = async () => {};
export const setNotificationChannelAsync = noop;
export const deleteNotificationChannelAsync = noop;
export const setNotificationCategoryAsync = noop;
export const dismissNotificationAsync = noop;
export const cancelScheduledNotificationAsync = async (id: string) => {
  const i = scheduled.findIndex((x) => x.identifier === id);
  if (i >= 0) scheduled.splice(i, 1);
};
