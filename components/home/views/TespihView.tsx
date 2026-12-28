import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, Line, Path, RadialGradient, Stop } from 'react-native-svg';
import { useEnter, useLoop } from '@/hooks/useMotion';
import { useTheme } from '@/hooks/useTheme';
import { CenterCount, TimesStrip, useCountdown, type HomeViewProps } from './shared';

const BEADS = 33;
const R = 128;
const TOP = 14;
const HEIGHT = TOP + R * 2 + 62;
/** İmamenin iki yanında bırakılan açıklık (derece) */
const GAP = 16;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function Bead({ index, fill, x, y }: { index: number; fill: SharedValue<number>; x: number; y: number }) {
  const show = useAnimatedProps(() => ({ fillOpacity: Math.min(1, Math.max(0, fill.value - index)) }));
  return <AnimatedCircle cx={x} cy={y} r={10.2} fill="url(#tane-dolu)" animatedProps={show} />;
}

/** 33 taneli tespih: bir önceki vakitten sıradakine doğru taneler dolar. */
export function TespihView(props: HomeViewProps) {
  const { width, rows } = props;
  const theme = useTheme();
  const c = useCountdown(props);
  const cx = width / 2;
  const cy = TOP + R;
  const filled = Math.round(c.progress * BEADS);
  const at = (deg: number, r = R) => ({ x: cx + r * Math.sin((deg * Math.PI) / 180), y: cy - r * Math.cos((deg * Math.PI) / 180) });
  // Alttan (imame) başlayıp saat yönünde
  const beadDeg = (i: number) => 180 + GAP + (i * (360 - GAP * 2)) / (BEADS - 1);
  const foot = cy + R;
  // Taneler açılışta tek tek, sonra vakit ilerledikçe birer birer dolar
  const fill = useSharedValue(props.motion ? 0 : filled);
  useEffect(() => {
    fill.value = props.motion ? withTiming(filled, { duration: 1500, easing: Easing.inOut(Easing.quad) }) : filled;
  }, [filled, props.motion, fill]);
  const enter = useEnter(props.motion, 500, 1400);
  const wave = useLoop(props.motion, 2200, false);
  const swing = useLoop(props.motion, 2100);
  const last = at(beadDeg(Math.max(0, filled - 1)));
  const ring = useAnimatedStyle(() => ({ opacity: enter.value * 0.8 * (1 - wave.value), transform: [{ scale: 1 + wave.value * 0.7 }] }));
  const sway = useAnimatedStyle(() => ({ transform: [{ rotate: `${(swing.value - 0.5) * 9}deg` }] }));
  return (
    <View>
      <View accessible accessibilityLabel={c.label} style={{ height: HEIGHT }}>
        <Svg width={width} height={HEIGHT} style={{ position: 'absolute' }}>
          <Defs>
            <RadialGradient id="tane-dolu" cx="0.35" cy="0.3" r="0.8">
              <Stop offset="0" stopColor="#FFFFFF" />
              <Stop offset="0.35" stopColor={theme.accentSoft} />
              <Stop offset="1" stopColor={theme.accent} />
            </RadialGradient>
            <RadialGradient id="tane-bos" cx="0.35" cy="0.3" r="0.8">
              <Stop offset="0" stopColor={theme.text} stopOpacity={0.34} />
              <Stop offset="1" stopColor={theme.text} stopOpacity={0.09} />
            </RadialGradient>
          </Defs>
          <Circle cx={cx} cy={cy} r={R} stroke={theme.accent} strokeOpacity={0.35} strokeWidth={1.2} fill="none" />
          {Array.from({ length: BEADS }, (_, i) => {
            const p = at(beadDeg(i));
            return (
              <G key={i}>
                <Circle cx={p.x} cy={p.y} r={10.2} fill="url(#tane-bos)" />
                <Bead index={i} fill={fill} x={p.x} y={p.y} />
              </G>
            );
          })}
          {/* Nişaneler: her 11 tanede bir */}
          {[10.5, 21.5].map((i) => {
            const p = at(beadDeg(i), R + 15);
            return <Circle key={i} cx={p.x} cy={p.y} r={3.2} fill={theme.accent} />;
          })}
        </Svg>
        {/* Son çekilen tane */}
        {filled > 0 ? <Animated.View style={[{ position: 'absolute', left: last.x - 11, top: last.y - 11, width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: theme.accentSoft }, ring]} /> : null}
        {/* İmame ve püskül hafifçe salınır */}
        <Animated.View style={[{ position: 'absolute', left: cx - 20, top: foot - 6, width: 40, height: 68, transformOrigin: '50% 0%' }, sway]}>
          <Svg width={40} height={68}>
            <Defs>
              <RadialGradient id="imame" cx="0.35" cy="0.3" r="0.8">
                <Stop offset="0" stopColor="#FFFFFF" />
                <Stop offset="0.35" stopColor={theme.accentSoft} />
                <Stop offset="1" stopColor={theme.accent} />
              </RadialGradient>
            </Defs>
            <Ellipse cx={20} cy={18} rx={7} ry={17} fill="url(#imame)" />
            <Circle cx={20} cy={38} r={4} fill={theme.accent} />
            {[-7, -3.5, 0, 3.5, 7].map((d) => (
              <Line key={d} x1={20 + d * 0.25} y1={41} x2={20 + d} y2={65} stroke={theme.accent} strokeWidth={1.8} strokeLinecap="round" />
            ))}
            <Path d="M16 46H24" stroke={theme.accentSoft} strokeWidth={2} />
          </Svg>
        </Animated.View>
        <View style={{ position: 'absolute', left: 0, right: 0, top: TOP, height: R * 2, justifyContent: 'center' }}>
          <CenterCount c={c} size={42} />
        </View>
      </View>
      <View style={{ marginTop: 14 }}>
        <TimesStrip rows={rows} width={width} icons />
      </View>
    </View>
  );
}
