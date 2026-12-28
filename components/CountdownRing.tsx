import { memo, useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Stop } from 'react-native-svg';
import { PRAYER_LABELS } from '@/constants/prayers';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import type { PrayerMoment } from '@/services/prayerTimeService';
import { Txt } from './Txt';

const SIZE = 250;
const STROKE = 12;
const R = SIZE / 2 - 24;
const TICKS = Array.from({ length: 60 }, (_, i) => {
  const a = (i * Math.PI) / 30;
  const [r1, r2] = [SIZE / 2 - 2, SIZE / 2 - (i % 5 === 0 ? 11 : 7)];
  return { x1: SIZE / 2 + r1 * Math.cos(a), y1: SIZE / 2 + r1 * Math.sin(a), x2: SIZE / 2 + r2 * Math.cos(a), y2: SIZE / 2 + r2 * Math.sin(a), at: i / 60 };
});
const C = 2 * Math.PI * R;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const pad = (n: number) => String(n).padStart(2, '0');

function fmt(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

/**
 * Bir önceki vakitten sonrakine ilerleyen dairesel geri sayım.
 * Sadece bu bileşen saniyede bir yeniden çizilir; Hafif Modda 15 sn'de bir ve animasyonsuz.
 */
export const CountdownRing = memo(function CountdownRing({ current, next, lite, preview, onTick }: { current?: PrayerMoment; next?: PrayerMoment; lite: boolean; preview?: boolean; onTick?: () => void }) {
  const theme = useTheme();
  const now = useNow(preview ? 60000 : lite ? 15000 : 1000);
  const remaining = next ? next.at.getTime() - now.getTime() : 0;
  const expired = !!next && remaining <= 0;
  useEffect(() => {
    if (expired) onTick?.();
  }, [expired, onTick]);

  const total = next && current ? next.at.getTime() - current.at.getTime() : 6 * 3600000;
  const progress = next ? Math.min(1, Math.max(0, 1 - remaining / total)) : 0;
  const shown = useSharedValue(lite ? progress : 0);
  useEffect(() => {
    // İlk açılışta dolarak gelir, sonra her saniye pürüzsüz ilerler (UI iş parçacığında)
    shown.value = lite ? progress : withTiming(progress, { duration: 950, easing: Easing.out(Easing.quad) });
  }, [progress, lite, shown]);
  const ring = useAnimatedProps(() => ({ strokeDashoffset: C * (1 - shown.value) }));

  if (!next) {
    return (
      <View className="items-center justify-center" style={{ height: SIZE }}>
        <Txt variant="muted">Vakit bilgisi bekleniyor…</Txt>
      </View>
    );
  }
  const name = PRAYER_LABELS[next.key];
  const hhmm = `${pad(next.at.getHours())}:${pad(next.at.getMinutes())}`;

  return (
    <View
      className="items-center justify-center"
      style={{ width: SIZE, height: SIZE, alignSelf: 'center' }}
      accessible
      accessibilityLabel={`${name} vaktine ${Math.floor(remaining / 3600000)} saat ${Math.floor((remaining % 3600000) / 60000)} dakika kaldı, saat ${hhmm}`}
    >
      <Svg width={SIZE} height={SIZE} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Defs>
          <LinearGradient id="halka" x1="1" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={theme.accentSoft} />
            <Stop offset="1" stopColor={theme.accent} />
          </LinearGradient>
        </Defs>
        {/* Altmış çizgi: geçen kısım vurgulu */}
        {TICKS.map(({ at, ...line }) => (
          <Line key={at} {...line} stroke={at <= progress ? theme.accent : theme.textMuted} strokeOpacity={at <= progress ? 0.9 : 0.28} strokeWidth={1.6} strokeLinecap="round" />
        ))}
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={theme.accent} strokeOpacity={0.13} strokeWidth={STROKE} fill="none" />
        <AnimatedCircle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke="url(#halka)" strokeWidth={STROKE} strokeLinecap="round" fill="none" strokeDasharray={`${C} ${C}`} animatedProps={ring} />
      </Svg>
      <Txt variant="muted">Sıradaki vakit</Txt>
      <Txt style={{ fontSize: 22, lineHeight: 28, fontWeight: '700', color: theme.accent }}>
        {name} {hhmm}
      </Txt>
      {/* Halkanın içine sığması için uygulama yazı ölçeği burada uygulanmaz */}
      <Txt allowFontScaling={false} style={{ marginTop: 4, fontSize: 36 / theme.fontScale, lineHeight: 44 / theme.fontScale, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
        {lite ? fmt(remaining).slice(0, 5) : fmt(remaining)}
      </Txt>
      <Txt variant="small">kaldı</Txt>
    </View>
  );
});
