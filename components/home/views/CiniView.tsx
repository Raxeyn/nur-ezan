import { LinearGradient } from 'expo-linear-gradient';
import { memo } from 'react';
import { View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { Txt } from '@/components/Txt';
import type { Theme } from '@/constants/theme';
import { useEnter, useLoop } from '@/hooks/useMotion';
import { useTheme } from '@/hooks/useTheme';
import { CenterCount, DIGITS, fit, rowLabel, useCountdown, type HomeViewProps } from './shared';

/** Sekiz köşeli yıldız (iki karenin birleşimi). r: uç noktaların merkeze uzaklığı */
function star(cx: number, cy: number, r: number) {
  const inner = (r * Math.SQRT1_2) / Math.cos(Math.PI / 8);
  const pts = Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8;
    const d = i % 2 ? inner : r;
    return `${(cx + d * Math.sin(a)).toFixed(1)} ${(cy - d * Math.cos(a)).toFixed(1)}`;
  });
  return `M${pts.join('L')}Z`;
}

const HEIGHT = 312;
const BIG = 304;

/** Yıldız ve haç çinisi: yıldızlar uç uca dizilir, aralarında haçlar kendiliğinden oluşur. Saniyelik çizime girmez. */
const Tiles = memo(function Tiles({ width, theme }: { width: number; theme: Theme }) {
  const cols = 7;
  const step = width / cols;
  const cy = HEIGHT / 2;
  const list: { x: number; y: number; k: number }[] = [];
  for (let j = -3; j <= 3; j++) for (let i = 0; i < cols; i++) list.push({ x: (i + 0.5) * step, y: cy + j * step, k: (i + j + 6) % 2 });
  return (
    <Svg width={width} height={HEIGHT} style={{ position: 'absolute' }}>
      <Path d={`M0 0H${width}V${HEIGHT}H0Z`} fill={theme.accent} fillOpacity={0.1} />
      {list.map((t, i) => (
        <Path key={i} d={star(t.x, t.y, step / 2)} fill={t.k ? theme.bg : theme.accent} fillOpacity={t.k ? 0.85 : 0.2} stroke={theme.accent} strokeOpacity={0.45} strokeWidth={1} />
      ))}
      {list.map((t, i) => (
        <Path key={`i${i}`} d={star(t.x, t.y, step / 5)} fill={theme.accent} fillOpacity={t.k ? 0.5 : 0.75} />
      ))}
    </Svg>
  );
});

/** Çini pano: ortada büyük yıldız içinde geri sayım, altında altı karo vakit. */
export function CiniView(props: HomeViewProps) {
  const { width, rows } = props;
  const theme = useTheme();
  const c = useCountdown(props);
  const enter = useEnter(props.motion, 1300, 100);
  const wave = useLoop(props.motion, 6500, false);
  // Yıldız 45 derecede kendisiyle çakışır: dönüş desenin kendi simetrisidir
  const bigStar = useAnimatedStyle(() => ({ transform: [{ rotate: `${(enter.value - 1) * 90}deg` }, { scale: 0.82 + enter.value * 0.18 }] }));
  const sheen = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(wave.value, [0, 0.4, 1], [-180, width + 60, width + 60]) }, { rotate: '18deg' }] }));
  return (
    <View>
      <View accessible accessibilityLabel={c.label} style={{ height: HEIGHT, borderRadius: 6, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        <Tiles width={width} theme={theme} />
        {/* Sırın üstünden geçen ışık */}
        {props.motion ? (
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: -40, width: 130, height: HEIGHT + 80 }, sheen]}>
            <LinearGradient colors={[theme.accentSoft + '00', theme.accentSoft + '59', theme.accentSoft + '00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
          </Animated.View>
        ) : null}
        <Animated.View style={[{ position: 'absolute', width: BIG, height: BIG }, bigStar]}>
          <Svg width={BIG} height={BIG}>
            <Path d={star(BIG / 2, BIG / 2, 150)} fill={theme.bg} stroke={theme.accent} strokeWidth={2} />
            <Path d={star(BIG / 2, BIG / 2, 138)} fill={theme.glass} stroke={theme.accent} strokeOpacity={0.4} strokeWidth={1} />
          </Svg>
        </Animated.View>
        <CenterCount c={c} size={42} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
        {rows.map((r) => {
          const on = r.state === 'next';
          return (
            <View
              key={r.key}
              accessible
              accessibilityLabel={rowLabel(r)}
              style={{ width: (width - 12) / 3 - 0.1, paddingVertical: 12, alignItems: 'center', borderRadius: 6, borderWidth: 1, borderColor: on ? theme.accent : theme.accent + '40', backgroundColor: on ? theme.accent : theme.glass }}
            >
              <Txt numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontSize: fit(theme, 13), color: on ? theme.onAccent : theme.textMuted }}>
                {r.label}
              </Txt>
              <Txt maxFontSizeMultiplier={1.15} style={{ fontSize: fit(theme, 19), fontWeight: '700', color: on ? theme.onAccent : theme.text, opacity: r.state === 'past' ? 0.55 : 1, ...DIGITS }}>
                {r.time}
              </Txt>
            </View>
          );
        })}
      </View>
    </View>
  );
}
