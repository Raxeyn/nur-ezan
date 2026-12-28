import { PRAYER_LABELS, PRAYER_ORDER, type PrayerKey } from '@/constants/prayers';
import type { DayTimes, PrayerMoment } from './prayerTimeService';

/** "HH:MM" → gün içindeki dakika */
export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export type PrayerState = 'past' | 'now' | 'next' | 'later';
export interface PrayerRow {
  key: PrayerKey;
  label: string;
  time: string;
  state: PrayerState;
}

/** Günün altı vakti ve durumu. Yatsıdan sonra sıradaki yarının imsağıdır: bugünün vakitleri geçmiş sayılır. */
export function prayerRows(today?: DayTimes, current?: PrayerMoment, next?: PrayerMoment): PrayerRow[] {
  const nextIndex = next && today && next.day.date === today.date ? PRAYER_ORDER.indexOf(next.key) : -1;
  return PRAYER_ORDER.map((key, i) => ({
    key,
    label: PRAYER_LABELS[key],
    time: today?.times[key] ?? '--:--',
    state: i === nextIndex ? 'next' : current && current.key === key && current.day.date === today?.date ? 'now' : today && (nextIndex === -1 || i < nextIndex) ? 'past' : 'later',
  }));
}

export interface SunPath {
  x: (min: number) => number;
  y: (min: number) => number;
  start: number;
  end: number;
}

/** Güneş / ay simgesi kenarda kesilmesin */
const EDGE = 22;

/** Güneş yolu: güneş doğarken ve batarken ufuk çizgisini keser, arada yükselir; öncesi ve sonrası ufkun altındadır. */
export function sunPath(times: Record<PrayerKey, string>, width: number, horizon: number, height: number, depth: number): SunPath {
  const rise = toMin(times.gunes);
  const set = toMin(times.aksam);
  const start = toMin(times.imsak) - 50;
  // Yaz aylarında yatsı gece yarısını geçebilir
  const yatsi = toMin(times.yatsi);
  const end = (yatsi < set ? yatsi + 1440 : yatsi) + 50;
  const clamp = (m: number) => Math.min(end, Math.max(start, m));
  // 0.6 üssü kubbeyi genişletir: altına geri sayım sığar
  return {
    start,
    end,
    x: (m) => EDGE + ((clamp(m) - start) / (end - start)) * (width - EDGE * 2),
    y: (raw) => {
      const m = clamp(raw);
      if (m < rise) return horizon + depth * Math.sin(((rise - m) / (rise - start)) * (Math.PI / 2));
      if (m > set) return horizon + depth * Math.sin(((m - set) / (end - set)) * (Math.PI / 2));
      return horizon - height * Math.max(0, Math.sin(((m - rise) / (set - rise)) * Math.PI)) ** 0.6;
    },
  };
}

/** Yolun SVG karşılığı (from–to dakikaları arası). */
export function tracePath(p: SunPath, from: number, to: number, step = 6): string {
  const pts: string[] = [];
  for (let m = from; m < to; m += step) pts.push(`${p.x(m).toFixed(1)} ${p.y(m).toFixed(1)}`);
  pts.push(`${p.x(to).toFixed(1)} ${p.y(to).toFixed(1)}`);
  return `M${pts.join('L')}`;
}

/** Yolun başından `to` dakikasına kadar örnek noktalar: çizgiyi ve güneşi animasyonla yürütmek için. at: 0–1 (çizgi uzunluğuna göre). */
export function tracePoints(p: SunPath, to: number, count = 48): { d: string; at: number[]; xs: number[]; ys: number[]; length: number } {
  const ms = Array.from({ length: count + 1 }, (_, i) => p.start + ((to - p.start) * i) / count);
  const xs = ms.map(p.x);
  const ys = ms.map(p.y);
  const acc = [0];
  for (let i = 1; i <= count; i++) acc.push(acc[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]));
  const length = Math.max(acc[count], 0.01);
  const at = acc.map((v, i) => (acc[count] > 0 ? v / length : i / count));
  return { d: `M${xs.map((x, i) => `${x.toFixed(1)} ${ys[i].toFixed(1)}`).join('L')}`, at, xs, ys, length };
}

/** 24 saatlik kadranda nokta: öğle 12:00 tepede, gece yarısı altta. */
export function dialPoint(min: number, r: number, c: number): { x: number; y: number } {
  const a = ((min - 720) / 1440) * 2 * Math.PI;
  return { x: c + r * Math.sin(a), y: c - r * Math.cos(a) };
}

export function dialArc(from: number, to: number, r: number, c: number): string {
  const span = (to - from + 1440) % 1440;
  const a = dialPoint(from, r, c);
  const b = dialPoint(to, r, c);
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)}A${r} ${r} 0 ${span > 720 ? 1 : 0} 1 ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

/** Yılın kaçıncı günü ve yıl sonuna kalan gün (duvar takvimi). */
export function dayOfYear(d: Date): { day: number; left: number } {
  const utc = (y: number, m: number, g: number) => Date.UTC(y, m, g) / 86400000;
  const day = utc(d.getFullYear(), d.getMonth(), d.getDate()) - utc(d.getFullYear(), 0, 0);
  const total = utc(d.getFullYear() + 1, 0, 0) - utc(d.getFullYear(), 0, 0);
  return { day, left: total - day };
}
