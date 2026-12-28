import { useEffect } from 'react';
import { View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Txt } from '@/components/Txt';
import { PRAYER_ICONS, PRAYER_LABELS } from '@/constants/prayers';
import type { Theme } from '@/constants/theme';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import type { PrayerRow } from '@/services/dayGeometry';
import { pad, type DayTimes, type PrayerMoment } from '@/services/prayerTimeService';

export interface HomeViewProps {
  /** Kullanılabilir genişlik (dp) */
  width: number;
  today?: DayTimes;
  current?: PrayerMoment;
  next?: PrayerMoment;
  rows: PrayerRow[];
  lite: boolean;
  /** Hareketli çizim (Hafif Modda kapalı) */
  motion: boolean;
  /** Ayarlardaki küçük önizleme: saniyelik sayaç çalışmaz */
  preview?: boolean;
  onTick?: () => void;
}

export interface Countdown {
  now: Date;
  /** Gün içindeki dakika */
  min: number;
  name: string;
  hhmm: string;
  h: string;
  m: string;
  s: string;
  /** Hafif Modda saniyesiz */
  text: string;
  progress: number;
  label: string;
}

/** Sıradaki vakte geri sayım. Yalnızca bunu kullanan görünüm saniyede bir çizilir (Hafif Modda 15 sn). */
export function useCountdown({ current, next, lite, preview, onTick }: Pick<HomeViewProps, 'current' | 'next' | 'lite' | 'preview' | 'onTick'>): Countdown {
  const now = useNow(preview ? 60000 : lite ? 15000 : 1000);
  const remaining = next ? next.at.getTime() - now.getTime() : 0;
  const expired = !!next && remaining <= 0;
  useEffect(() => {
    if (expired) onTick?.();
  }, [expired, onTick]);
  const total = next && current ? next.at.getTime() - current.at.getTime() : 6 * 3600000;
  const sec = Math.max(0, Math.floor(remaining / 1000));
  const [h, m, s] = [pad(Math.floor(sec / 3600)), pad(Math.floor((sec % 3600) / 60)), pad(sec % 60)];
  const name = next ? PRAYER_LABELS[next.key] : '';
  const hhmm = next ? `${pad(next.at.getHours())}:${pad(next.at.getMinutes())}` : '--:--';
  return {
    now,
    min: now.getHours() * 60 + now.getMinutes(),
    name,
    hhmm,
    h,
    m,
    s,
    text: lite ? `${h}:${m}` : `${h}:${m}:${s}`,
    progress: next ? Math.min(1, Math.max(0, 1 - remaining / total)) : 0,
    label: `${name} vaktine ${Number(h)} saat ${Number(m)} dakika kaldı, saat ${hhmm}`,
  };
}

/** Sabit ölçülü alanlarda uygulamanın yazı ölçeği taşmaya yol açmasın: en çok %12 büyür. */
export const fit = (theme: Theme, size: number) => size / Math.max(1, theme.fontScale / 1.12);

/** Dar bir hücreye "00:00" sığsın (sistem yazı ölçeği en çok 1,1 kabul edilir). */
export const fitTime = (theme: Theme, size: number, cell: number) => Math.min(fit(theme, size), cell / (3.4 * theme.fontScale));

export const DIGITS = { fontVariant: ['tabular-nums' as const] };

/** Çizimlerin ortasında: vakit adı ve saati, kalan süre. */
export function CenterCount({ c, size = 38, color, accent, muted }: { c: Countdown; size?: number; color?: string; accent?: string; muted?: string }) {
  const theme = useTheme();
  const px = size / theme.fontScale;
  return (
    <View style={{ alignItems: 'center' }}>
      <Txt allowFontScaling={false} style={{ fontSize: 18 / theme.fontScale, lineHeight: 25 / theme.fontScale, fontWeight: '700', color: accent ?? theme.accent }}>
        {c.name} {c.hhmm}
      </Txt>
      <Txt allowFontScaling={false} style={{ fontSize: px, lineHeight: px * 1.2, fontWeight: '700', color: color ?? theme.text, ...DIGITS }}>
        {c.text}
      </Txt>
      <Txt allowFontScaling={false} style={{ fontSize: 13 / theme.fontScale, lineHeight: 18 / theme.fontScale, color: muted ?? theme.textMuted }}>
        kaldı
      </Txt>
    </View>
  );
}

/** Altı vakit yan yana; sıradaki vurgulu. */
export function TimesStrip({ rows, width, icons, color, muted, accent }: { rows: PrayerRow[]; width: number; icons?: boolean; color?: string; muted?: string; accent?: string }) {
  const theme = useTheme();
  const ink = color ?? theme.text;
  const soft = muted ?? theme.textMuted;
  const hot = accent ?? theme.accent;
  return (
    <View style={{ flexDirection: 'row' }}>
      {rows.map((r) => {
        const on = r.state === 'next';
        return (
          <View
            key={r.key}
            style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 14, backgroundColor: on ? hot + '26' : 'transparent', opacity: r.state === 'past' ? 0.55 : 1 }}
            accessible
            accessibilityLabel={rowLabel(r)}
          >
            {icons ? <Icon name={PRAYER_ICONS[r.key]} size={17} color={on ? hot : soft} /> : null}
            <Txt numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ marginTop: icons ? 4 : 0, fontSize: fitTime(theme, 12, width / 6), color: on ? hot : soft }}>
              {r.label}
            </Txt>
            <Txt numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: fitTime(theme, 15, width / 6), fontWeight: '700', color: on ? hot : ink, ...DIGITS }}>
              {r.time}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

export const rowLabel = (r: PrayerRow) => `${r.label} ${r.time}${r.state === 'next' ? ', sıradaki' : r.state === 'now' ? ', şu anki vakit' : ''}`;
