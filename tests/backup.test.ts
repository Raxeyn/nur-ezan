import { beforeEach, expect, test } from 'vitest';
import { createBackup, parseBackup, restoreBackup } from '@/services/backup';
import { normalizeSettings } from '@/services/settings';
import { memory } from './stubs/async-storage';

beforeEach(() => memory.clear());

test('yedek alınır, silinir, geri yüklenir; önbellek ve alarmlar girmez', async () => {
  memory.set('nur.tracker.v1', '{"kaza":{"ogle":3}}');
  memory.set('nur.esma.v1', '[1,2]');
  memory.set('nur.notif.alarms.v1', '{"a":1}');
  memory.set('nur.prayer.cache.v1', '{"location":{"latitude":41}}');
  const text = await createBackup();
  expect(text).not.toMatch(/latitude|alarms/);
  memory.clear();
  memory.set('nur.zikir.v1', '{"count":5}');
  await restoreBackup(parseBackup(text));
  expect(Object.fromEntries(memory)).toEqual({ 'nur.tracker.v1': '{"kaza":{"ogle":3}}', 'nur.esma.v1': '[1,2]', 'nur.zikir.v1': '{"count":5}' });
});

test('telefona özel MP3 yedeğe girmez, ses varsayılana döner', async () => {
  memory.set('nur.settings.v1', JSON.stringify({ userName: 'Ali', adhanSound: 'custom', customSound: { uri: 'file:///x.mp3', name: 'x' }, prayerNotifs: { ogle: { enabled: false, sound: 'custom' } } }));
  const text = await createBackup();
  expect(text).not.toMatch(/x\.mp3|custom/);
  const s = normalizeSettings(parseBackup(text).data.settings);
  expect([s.userName, s.prayerNotifs.ogle.enabled, s.prayerNotifs.ogle.sound]).toEqual(['Ali', false, 'varsayilan']);
});

test('yabancı, bozuk ve daha yeni dosyalar reddedilir; bozuk alanlar atlanır', () => {
  for (const bad of ['', 'merhaba', '[]', '{"app":"baska","format":1,"data":{}}']) expect(() => parseBackup(bad)).toThrow('Taha yedeği değil');
  expect(() => parseBackup('{"app":"taha","format":2,"data":{"esma":[1]}}')).toThrow('güncelle');
  expect(() => parseBackup('{"app":"taha","format":1,"data":{"tracker":[],"esma":{}}}')).toThrow('boş');
  expect(parseBackup('{"app":"taha","format":1,"data":{"tracker":"x","esma":[1],"alarms":{}}}').data).toEqual({ esma: [1] });
});
