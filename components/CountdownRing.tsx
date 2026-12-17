import { memo, useEffect } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { PRAYER_LABELS } from '@/constants/prayers';
import { useTheme } from '@/hooks/useTheme';
import { useNow } from '@/hooks/useNow';
import type { PrayerMoment } from '@/services/prayerTimeService';
import { Txt } from './Txt';

const SIZE = 236;
const STROKE = 12;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

function fmt(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(h)}:${p(m)}:${p(sec)}`;
}

/**
 * Bir önceki vakitten sonrakine ilerleyen dairesel geri sayım halkası.
 * Sadece bu bileşen saniyede bir yeniden çizilir; Hafif Modda 15 sn'de bir.
 */
export const CountdownRing = memo(function CountdownRing({ current, next, lite, onTick }: { current?: PrayerMoment; next?: PrayerMoment; lite: boolean; onTick?: () => void }) {
  const theme = useTheme();
  const now = useNow(lite ? 15000 : 1000);
  const expired = !!next && next.at.getTime() - now.getTime() <= 0;
  useEffect(() => {
    if (expired) onTick?.();
  }, [expired, onTick]);
  if (!next) {
    return (
      <View className="items-center justify-center" style={{ height: SIZE }}>
        <Txt variant="muted">Vakit bilgisi bekleniyor…</Txt>
      </View>
    );
  }
  const remaining = next.at.getTime() - now.getTime();
  const total = current ? next.at.getTime() - current.at.getTime() : 6 * 3600000;
  const progress = Math.min(1, Math.max(0, 1 - remaining / total));
  const display = lite ? fmt(remaining).slice(0, 5) : fmt(remaining);

  return (
    <View className="items-center justify-center" style={{ width: SIZE, height: SIZE, alignSelf: 'center' }}>
      <Svg width={SIZE} height={SIZE} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Defs>
          <LinearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={theme.accentSoft} />
            <Stop offset="1" stopColor={theme.accent} />
          </LinearGradient>
        </Defs>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke="rgba(255,255,255,0.08)" strokeWidth={STROKE} fill="none" />
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          stroke="url(#g)"
          strokeWidth={STROKE}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${C} ${C}`}
          strokeDashoffset={C * (1 - progress)}
        />
      </Svg>
      <Txt variant="muted">{PRAYER_LABELS[next.key]} vaktine</Txt>
      <Txt className="text-5xl font-bold" style={{ fontVariant: ['tabular-nums'], marginVertical: 4 }}>
        {display}
      </Txt>
      <Txt variant="accent">
        {String(next.at.getHours()).padStart(2, '0')}:{String(next.at.getMinutes()).padStart(2, '0')}
      </Txt>
    </View>
  );
});
