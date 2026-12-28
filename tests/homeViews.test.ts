import { expect, test } from 'vitest';
import { HOME_VIEWS } from '@/constants/homeViews';
import { dayOfYear, dialPoint, prayerRows, sunPath, tracePoints } from '@/services/dayGeometry';
import { getCurrentAndNext, type DayTimes } from '@/services/prayerTimeService';
import { normalizeSettings } from '@/services/settings';

const times = { imsak: '06:47', gunes: '08:18', ogle: '13:07', ikindi: '15:28', aksam: '17:46', yatsi: '19:20' };
const hijri = { day: 19, month: 7, monthName: 'Recep', year: 1448 };
const days = ['2026-12-27', '2026-12-28', '2026-12-29'].map((date) => ({ date, times, hijri })) as DayTimes[];
const states = (h: number, m: number) => {
  const { current, next } = getCurrentAndNext(days, new Date(2026, 11, 28, h, m));
  return prayerRows(days[1], current, next).map((r) => r.state);
};

test('vakit durumları gün boyunca doğru', () => {
  expect(states(11, 12)).toEqual(['past', 'now', 'next', 'later', 'later', 'later']);
  expect(states(3, 0)).toEqual(['next', 'later', 'later', 'later', 'later', 'later']);
  expect(states(23, 0)).toEqual(['past', 'past', 'past', 'past', 'past', 'now']);
});

test('güneş ufku doğuşta ve batışta keser, öğlede tepededir; yatsı gece yarısını geçse de bozulmaz', () => {
  const p = sunPath(times, 350, 190, 150, 30);
  expect(p.y(498)).toBeCloseTo(190);
  expect(p.y(1066)).toBeCloseTo(190);
  expect(p.y(782)).toBeCloseTo(40);
  expect(p.x(0)).toBe(22);
  expect(p.x(5000)).toBe(328);
  const yaz = sunPath({ ...times, imsak: '02:40', gunes: '04:50', aksam: '21:20', yatsi: '00:10' }, 350, 190, 150, 30);
  expect(yaz.end).toBeGreaterThan(yaz.start + 1000);
});

test('kadranda öğle tepede, gece yarısı altta', () => {
  expect(dialPoint(720, 100, 150)).toEqual({ x: 150, y: 50 });
  expect(dialPoint(0, 100, 150).y).toBeCloseTo(250);
});

test('duvar takvimi gün sayısı', () => {
  expect(dayOfYear(new Date(2026, 11, 28))).toEqual({ day: 362, left: 3 });
  expect(dayOfYear(new Date(2028, 11, 31))).toEqual({ day: 366, left: 0 });
});

test('görünüm ayarı: 10 görünüm, bozuk değer varsayılana döner', () => {
  expect(new Set(HOME_VIEWS.map((v) => v.id)).size).toBe(10);
  expect(normalizeSettings({ homeView: 'tespih' }).homeView).toBe('tespih');
  expect(normalizeSettings({ homeView: 'yok' as never }).homeView).toBe('ufuk');
  expect(normalizeSettings({}).homeView).toBe('ufuk');
});

test('güneşin animasyon yolu baştan şu ana kadar kesintisiz artar', () => {
  const p = sunPath(times, 350, 190, 150, 30);
  const t = tracePoints(p, 672);
  expect(t.at[0]).toBe(0);
  expect(t.at.at(-1)).toBeCloseTo(1);
  expect(t.at.every((v, i) => i === 0 || v > t.at[i - 1])).toBe(true);
  expect(t.xs.at(-1)).toBeCloseTo(p.x(672));
  // Gece yarısından sonra yol henüz başlamamıştır: animasyon aralığı yine geçerli kalmalı
  const bos = tracePoints(p, p.start);
  expect(bos.at.every((v, i) => i === 0 || v > bos.at[i - 1])).toBe(true);
});
