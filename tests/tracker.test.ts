import { expect, test } from 'vitest';
import { nextMilestone, normalizeProgress } from '@/services/dailyProgress';
import * as T from '@/services/prayerTracker';

const D = '2026-12-28';
const fill = (s: T.TrackerState, date: string, mark: T.PrayerMark) => T.TRACKED.reduce((acc, p) => T.applyMark(acc, date, p, mark), s);

test('seri: bugün eksikse bozulmaz, dün eksikse biter, muaf gün atlanır', () => {
  let s = fill(fill(T.emptyTracker(), D, 'kilindi'), '2026-12-27', 'kilindi');
  expect(T.streakOf(s, D)).toBe(2);
  expect(T.streakOf(s, '2026-12-29')).toBe(2);
  expect(T.streakOf(s, '2026-12-30')).toBe(0);
  s = fill(fill(s, '2026-12-26', 'muaf'), '2026-12-25', 'cemaat');
  expect(T.streakOf(s, D)).toBe(3);
});

test('kılınmadı işareti kaza borcunu bir kez artırır, geri alınca düşer', () => {
  let s = T.applyMark(T.emptyTracker(), D, 'ogle', 'kilinmadi');
  s = T.applyMark(s, D, 'ogle', 'kilinmadi');
  expect(s.kaza.ogle).toBe(1);
  expect(T.applyMark(s, D, 'ogle', 'kaza').kaza.ogle).toBe(0);
});

test('kaza hesabı ve kılınan kaza', () => {
  let s = T.addKazaDays(T.emptyTracker(), T.kazaDays(1, 2), true);
  expect(T.kazaTotal(s)).toBe(425 * 6);
  s = T.completeKaza(s, 'vitir');
  expect([s.kaza.vitir, s.kazaDone]).toEqual([424, 1]);
});

test('gece yarısından sonra kılınan yatsı önceki güne yazılır', () => {
  expect(T.dateForPrayer('yatsi', '06:47', new Date(2026, 11, 28, 1))).toBe('2026-12-27');
  expect(T.dateForPrayer('yatsi', '06:47', new Date(2026, 11, 28, 20))).toBe(D);
});

test('bozuk kayıtlar temizlenir', () => {
  expect(T.normalizeTracker({ days: { x: {}, [D]: { ogle: 'zz' } }, kaza: { ogle: -4 } } as never)).toEqual(T.emptyTracker());
  expect(normalizeProgress({ days: { [D]: { ayahs: ['1:1', '1:1', 'x'], zikir: -3 } } }).days[D]).toEqual({ ayahs: ['1:1'], zikir: 0 });
  expect([nextMilestone(0), nextMilestone(7), nextMilestone(365)]).toEqual([3, 14, 730]);
});
