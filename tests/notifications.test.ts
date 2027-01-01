import { expect, test } from 'vitest';
import { scheduleAll, updateStickyPrayerBar } from '@/services/notificationService';
import { ESMA_SES } from '@/data/esmaSes';
import { ESMA, esmaOfDay } from '@/data/esma';
import { planFor } from '@/services/notificationService';
import { DEFAULT_SETTINGS, normalizeSettings, type PrayerNotifs, type Settings } from '@/services/settings';
import { applyOffsets } from '@/services/prayerTimeService';
import { ILLER, searchIller } from '@/data/iller';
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
  expect(w.lock).toEqual({ enabled: false, place: 'alt', position: 45, times: false, style: 'sade', backdrop: true });
  expect(w.daily).toHaveLength(14);
  expect(w.daily.every((d: { times?: object }) => d.times)).toBe(true);
});

test('eski ayarlar kayıpsız taşınır', () => {
  const s = normalizeSettings({ appTheme: 'vakit', prayerNotifs: { ogle: { preAlert: true } } });
  expect([s.appTheme, s.prayerNotifs.ogle.preAlertMin, s.prayerNotifs.aksam.preAlertMin]).toEqual(['nur', 5, 15]);
  expect(normalizeSettings({ lockScreen: { enabled: true, position: 400 } }).lockScreen).toEqual({ enabled: true, place: 'alt', position: 85, times: false, style: 'sade', backdrop: true });
  expect(normalizeSettings({ appTheme: 'zumrut' }).appTheme).toBe('zumrut');
  expect(normalizeSettings({ appTheme: 'vakit', uiVersion: 2 }).appTheme).toBe('vakit');
});

test('ezan iki kez çalmaz: aynı vakte tek alarm, yeniden kurulum çoğaltmaz, okunmuş vakit yeniden kurulmaz', async () => {
  const days = makeDays(20);
  await Promise.all([scheduleAll(days, full), scheduleAll(days, full), scheduleAll(days, full)]);
  const adhan = kind('adhan').map((r) => `${r.content.data.prayer}${new Date(r.trigger.date).toDateString()}`);
  expect(new Set(adhan).size).toBe(adhan.length);
  const total = scheduled.length;
  // Kurulu ilk ezan az önce okunmuş; ardından vakitler iki dakika ileri kaymış olsun
  const first = [...kind('adhan')].sort((a, b) => +new Date(a.trigger.date) - +new Date(b.trigger.date))[0];
  const alarms = JSON.parse(memory.get('nur.notif.alarms.v1')!);
  memory.set('nur.notif.alarms.v1', JSON.stringify({ ...alarms, [first.identifier!]: Date.now() - 1000 }));
  await scheduleAll(days, full);
  expect(scheduled.length).toBeLessThanOrEqual(total);
  // Çalmış alarm yeniden kurulmadı: eski kaydın anı değişmedi
  expect(JSON.parse(memory.get('nur.notif.alarms.v1')!)[first.identifier!]).toBeLessThan(Date.now());
});

test('vakit öncesi uyarı seçili sesi hiç çalmaz', () => {
  for (const adhanSound of ['istanbul', 'mekke', 'medine', 'custom', 'kisa_ezan_1', 'melodi_1', 'sistem'] as Settings['adhanSound'][]) {
    const pre = planFor({ ...DEFAULT_SETTINGS.prayerNotifs.ogle, preAlert: true }, { adhanSound, customSound: null } as never, 'pre');
    expect([pre.sound, pre.kind, pre.custom]).toEqual(['default', 'pre', false]);
  }
  expect(planFor(DEFAULT_SETTINGS.prayerNotifs.ogle, { adhanSound: 'melodi_1' } as never, 'at').channelId).toBe('uyari-melodi_1-v2');
  const own = (channelId?: string) => planFor(DEFAULT_SETTINGS.prayerNotifs.ogle, { adhanSound: 'custom', customSound: { uri: 'x', name: 'x', channelId } }, 'at');
  expect([own('ezan-ozel-1').channelId, own('ezan-ozel-1').custom, own().custom]).toEqual(['ezan-ozel-1', false, true]);
});

test('dakika ayarı vakti ve alarmı kaydırır, kayıtlı vakti değiştirmez', async () => {
  const days = makeDays(3);
  const off = normalizeSettings({ timeOffsets: { aksam: 4, yatsi: 999, ogle: -3 } } as never).timeOffsets;
  expect([off.aksam, off.yatsi, off.ogle, off.imsak]).toEqual([4, 30, -3, 0]);
  const moved = applyOffsets(days, off);
  expect([moved[0].times.aksam, moved[0].times.yatsi, moved[0].times.ogle, days[0].times.aksam]).toEqual(['17:50', '19:50', '13:04', '17:46']);
  await scheduleAll(moved, DEFAULT_SETTINGS);
  const t = new Date(kind('adhan').filter((r) => r.content.data.prayer === 'aksam').at(-1)!.trigger.date);
  expect([t.getHours(), t.getMinutes(), t.getSeconds()]).toEqual([17, 50, 0]);
  expect(applyOffsets(days, DEFAULT_SETTINGS.timeOffsets)).toBe(days);
});

test('il araması Türkçe harfe takılmaz; 81 il Türkiye içinde', () => {
  expect(ILLER).toHaveLength(81);
  expect(ILLER.every((x) => x.latitude > 35.8 && x.latitude < 42.2 && x.longitude > 25.6 && x.longitude < 44.9)).toBe(true);
  for (const [q, want] of [['izmir', 'İzmir'], ['IĞDIR', 'Iğdır'], ['sanliurfa', 'Şanlıurfa'], ['İST', 'İstanbul']]) expect(searchIller(q)[0]?.label).toBe(want);
});

test('esmaül hüsna: 99 ayrı isim, günün ismi sırayla döner', () => {
  expect([ESMA.length, new Set(ESMA.map((e) => e.name)).size, new Set(ESMA.map((e) => e.arabic)).size]).toEqual([99, 99, 99]);
  expect(Object.keys(ESMA_SES).map(Number)).toEqual(ESMA.map((e) => e.no));
  const daily = Array.from({ length: 99 }, (_, i) => esmaOfDay(new Date(2026, 0, i + 1)).name);
  expect(new Set(daily).size).toBe(92);
  expect(daily).not.toContain('El-Müzil');
});
