import type { DayTimes } from '@/services/prayerTimeService';
import { ymd } from '@/services/prayerTimeService';

export const TIMES = { imsak: '06:47', gunes: '08:18', ogle: '13:07', ikindi: '15:28', aksam: '17:46', yatsi: '19:20' };
export function makeDays(n: number, from = new Date()): DayTimes[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, 12);
    return { date: ymd(d), times: TIMES, hijri: { day: Math.min(18 + i, 30), month: 7, monthName: 'Recep', year: 1448 } };
  });
}
