import { expect, test } from 'vitest';
import * as P from '@/services/plans';
import { isValidPurchase, LIFETIME, MONTHLY } from '@/services/billing';
import { hasAccess, stillOwned } from '@/services/premium';
import { emptyTracker, TRACKED, type PrayerMark, type TrackerState } from '@/services/prayerTracker';
import { codeOfSymbol, describeWeather } from '@/services/weatherService';

const T = '2026-12-30';
const day = (m: PrayerMark) => Object.fromEntries(TRACKED.map((p) => [p, m]));

test('hatim: günlük pay gün içinde sabit, ertesi gün kalana göre yeniden bölünür', () => {
  let p = P.newHatim(T, 30);
  expect(P.hatimStatus(p, T)).toMatchObject({ daysLeft: 30, goal: 21, goalPage: 21, left: 21, behind: 0 });
  p = P.setHatimPage(p, T, 10);
  expect(P.hatimStatus(p, T)).toMatchObject({ goal: 21, read: 10, left: 11 });
  expect(P.hatimStatus(p, '2026-12-31')).toMatchObject({ daysLeft: 29, goal: 21, goalPage: 31, read: 0, behind: 10 });
  p = P.setHatimPage(p, '2026-12-31', 700);
  expect([p.page, p.done, P.hatimStatus(p, '2026-12-31').finished]).toEqual([604, 1, true]);
  expect(P.setHatimPage(p, '2026-12-31', 603).done).toBe(0);
  expect(P.hatimStatus(P.newHatim('2026-11-01', 30), T)).toMatchObject({ late: true, daysLeft: 1, goal: 604 });
  expect(P.normalizeHatim({ start: 'x' })).toBeNull();
});

test('kaza planı: bitiş günü, bugünün payı ve önde olma', () => {
  const t: TrackerState = { ...emptyTracker(), kaza: { imsak: 20, ogle: 0, ikindi: 0, aksam: 0, yatsi: 0, vitir: 1 }, kazaDone: 7 };
  const p = { start: '2026-12-29', perDay: 5, base: 0 };
  expect(P.kazaPlanStatus(p, t, T)).toEqual({ left: 21, done: 7, todayLeft: 3, ahead: 0, days: 5, finish: '2027-01-03' });
  expect(P.kazaPlanStatus({ ...p, start: T }, t, T)).toMatchObject({ todayLeft: 0, ahead: 2 });
  expect(P.kazaPlanStatus(p, emptyTracker(), T)).toMatchObject({ left: 0, todayLeft: 0, finish: null });
});

test('rapor: kayıttan önceki günler, muaf vakitler ve bugünün boşları sayılmaz', () => {
  const t: TrackerState = { ...emptyTracker(), days: { '2026-12-27': day('cemaat'), '2026-12-28': day('muaf'), '2026-12-29': { ...day('kilindi'), imsak: 'kilinmadi' }, [T]: { imsak: 'kaza' } } };
  const r = P.reportOf(t, '2026-12-01', '2026-12-31', T);
  expect([r.expected, r.prayed, r.jamaah, r.kaza, r.fullDays]).toEqual([11, 10, 5, 1, 1]);
  expect(r.byPrayer.imsak).toEqual({ prayed: 2, expected: 3 });
  expect(P.reportOf(emptyTracker(), '2026-12-01', T, T).expected).toBe(0);
  expect(P.bestStreak({ ...t, days: { '2026-12-01': day('kilindi'), '2026-12-02': day('muaf'), '2026-12-03': day('cemaat'), '2026-12-05': day('kilindi') } })).toBe(2);
});

test('Premium: GitHub sürümünde hepsi açık; Play’de eskiler yalnızca eski özellikleri görür', () => {
  const e = { store: 'play', owned: false, legacy: false } as const;
  expect(hasAccess('rapor', { ...e, store: 'github' })).toBe(true);
  expect([hasAccess('gorunum', e), hasAccess('gorunum', { ...e, legacy: true }), hasAccess('rapor', { ...e, legacy: true }), hasAccess('rapor', { ...e, owned: true })]).toEqual([false, true, false, true]);
});

test('MET Norway simgeleri', () => {
  const label = (s: string) => describeWeather(codeOfSymbol(s), true).label;
  expect(['clearsky_day', 'partlycloudy_night', 'cloudy', 'fog', 'lightrain', 'heavyrainshowers_day', 'snow', 'rainandthunder'].map(label)).toEqual(['Açık', 'Parçalı bulutlu', 'Bulutlu', 'Sisli', 'Çiseleme', 'Sağanak', 'Karlı', 'Fırtınalı']);
});

test('satın alma: bekleyen, askıdaki ve yabancı ürünler Premium açmaz; Play’e 30 gün ulaşılamazsa kapanır', () => {
  const p = { productId: MONTHLY, purchaseState: 'purchased' };
  expect([p, { ...p, productId: LIFETIME }, { ...p, purchaseState: 'pending' }, { ...p, isSuspendedAndroid: true }, { ...p, productId: 'x' }].map(isValidPurchase)).toEqual([true, true, false, false, false]);
  const now = Date.now();
  expect([{ plan: MONTHLY, checkedAt: now - 29 * 86400000 }, { plan: MONTHLY, checkedAt: now - 31 * 86400000 }, { plan: null, checkedAt: now }, { legacy: true }].map((s) => stillOwned(s, now))).toEqual([true, false, false, false]);
});
