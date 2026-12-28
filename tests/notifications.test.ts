import { expect, test } from 'vitest';
import { scheduleAll, updateStickyPrayerBar } from '@/services/notificationService';
import { DEFAULT_SETTINGS, normalizeSettings, type PrayerNotifs, type Settings } from '@/services/settings';
import { makeDays } from './helpers';
import { memory } from './stubs/async-storage';
import { scheduled } from './stubs/notifications';

const all = (patch: object) => Object.fromEntries(Object.entries(DEFAULT_SETTINGS.prayerNotifs).map(([k, v]) => [k, { ...v, ...(k === 'gunes' ? {} : patch) }])) as unknown as PrayerNotifs;
const kind = (k: string) => scheduled.filter((r) => r.content.data.kind === k);
const full: Settings = { ...DEFAULT_SETTINGS, hijriDayNotif: true, prayerNotifs: all({ preAlert: true, preAlertMin: 15 }) };

test('ön uyarı ezandan tam 15 dakika önce, kota aşılmaz, tekrar yok', async () => {
  await scheduleAll(makeDays(20), full);
  expect(scheduled.length).toBeLessThanOrEqual(120);
  const at = (r: (typeof scheduled)[number]) => new Date(r.trigger.date).getTime();
  for (const p of kind('pre')) expect(kind('adhan').some((a) => a.content.data.prayer === p.content.data.prayer && at(a) - at(p) === 15 * 60000)).toBe(true);
  const ids = scheduled.map((r) => `${r.content.data.kind}${r.content.data.prayer ?? ''}${at(r)}`);
  expect(new Set(ids).size).toBe(ids.length);
  expect(kind('hijri')[0].content.title).toMatch(/Recep 1448/);
});

test('kapatılan türler kurulmaz; ana şalter hepsini kapatır', async () => {
  await scheduleAll(makeDays(20), { ...full, hijriDayNotif: false, prayedReminder: false, specialNotifs: false });
  expect(kind('hijri').length + kind('kabul').length + kind('special').length).toBe(0);
  await scheduleAll(makeDays(20), { ...full, adhanEnabled: false });
  expect(scheduled.length).toBe(0);
});

test('bildirim kartı ana ekranla aynı vakitleri 14 gün için yazar', async () => {
  await updateStickyPrayerBar(makeDays(20), full, 'Üsküdar');
  const w = JSON.parse(memory.get('nur.widget')!);
  expect(w.sticky).toEqual({ enabled: true, accent: '#BFA8FF', showHijri: true, style: 'detailed' });
  expect(w.lock).toEqual({ enabled: false, position: 45, times: true });
  expect(w.daily).toHaveLength(14);
  expect(w.daily.every((d: { times?: object }) => d.times)).toBe(true);
});

test('eski ayarlar kayıpsız taşınır', () => {
  const s = normalizeSettings({ appTheme: 'vakit', prayerNotifs: { ogle: { preAlert: true } } });
  expect([s.appTheme, s.prayerNotifs.ogle.preAlertMin, s.prayerNotifs.aksam.preAlertMin]).toEqual(['nur', 5, 15]);
  expect(normalizeSettings({ lockScreen: { enabled: true, position: 400 } }).lockScreen).toEqual({ enabled: true, position: 85, times: true });
  expect(normalizeSettings({ appTheme: 'zumrut' }).appTheme).toBe('zumrut');
  expect(normalizeSettings({ appTheme: 'vakit', uiVersion: 2 }).appTheme).toBe('vakit');
});
