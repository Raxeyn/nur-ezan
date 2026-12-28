import { useMemo } from 'react';
import { View } from 'react-native';
import Animated, { interpolate, useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Icon } from '@/components/Icon';
import { useEnter, useLoop } from '@/hooks/useMotion';
import { useTheme } from '@/hooks/useTheme';
import { sunPath, toMin, tracePath, tracePoints } from '@/services/dayGeometry';
import type { DayTimes } from '@/services/prayerTimeService';
import { CenterCount, TimesStrip, useCountdown, type HomeViewProps } from './shared';

const TOP = 34;
const RISE = 158;
const DEPTH = 34;
const HORIZON = TOP + RISE;
const HEIGHT = HORIZON + DEPTH + 16;
const GLOW = 150;
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Güneş ufuktan doğar, gün boyu yükselip batar; vakitler yolun üstündeki duraklardır. */
export function UfukView(props: HomeViewProps) {
  return props.today ? <Ufuk {...props} today={props.today} /> : null;
}

function Ufuk(props: HomeViewProps & { today: DayTimes }) {
  const { width, today, rows, motion } = props;
  const theme = useTheme();
  const c = useCountdown(props);
  const path = useMemo(() => sunPath(today.times, width, HORIZON, RISE, DEPTH), [today, width]);
  const day = c.min >= toMin(today.times.gunes) && c.min < toMin(today.times.aksam);
  // Güneş açılışta sabahtan şu ana kadar yolu yürür
  const track = useMemo(() => tracePoints(path, Math.min(path.end, Math.max(path.start, c.min))), [path, c.min]);
  const enter = useEnter(motion, 1700, 150);
  const breath = useLoop(motion, 2600);
  const { at, xs, ys, length } = track;
  const sun = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(enter.value, at, xs) }, { translateY: interpolate(enter.value, at, ys) }] }));
  const halo = useAnimatedStyle(() => ({ opacity: 0.55 - breath.value * 0.3, transform: [{ scale: 1 + breath.value * 0.35 }] }));
  const line = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - enter.value) }));

  return (
    <View style={{ borderRadius: 30, overflow: 'hidden', borderWidth: 1, borderColor: theme.glassBorder, backgroundColor: theme.glass }}>
      <View accessible accessibilityLabel={c.label} style={{ height: HEIGHT }}>
        <Animated.View style={[{ position: 'absolute', left: -GLOW, top: -GLOW }, sun]}>
          <Svg width={GLOW * 2} height={GLOW * 2}>
            <Defs>
              <RadialGradient id="ufuk-isik" cx="0.5" cy="0.5" r="0.5">
                <Stop offset="0" stopColor={theme.accent} stopOpacity={0.42} />
                <Stop offset="0.35" stopColor={theme.accent} stopOpacity={0.13} />
                <Stop offset="1" stopColor={theme.accent} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={GLOW} cy={GLOW} r={GLOW} fill="url(#ufuk-isik)" />
          </Svg>
        </Animated.View>
        <Svg width={width} height={HEIGHT} style={{ position: 'absolute' }}>
          <Defs>
            <LinearGradient id="ufuk-yer" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme.bg} stopOpacity={theme.mode === 'light' ? 0.5 : 0.75} />
              <Stop offset="1" stopColor={theme.bg} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={tracePath(path, path.start, path.end)} stroke={theme.fillStrong} strokeWidth={2} fill="none" />
          <AnimatedPath d={track.d} stroke={theme.accent} strokeWidth={3} strokeLinecap="round" fill="none" strokeDasharray={`${length} ${length + 10}`} animatedProps={line} />
          <Rect y={HORIZON} width={width} height={HEIGHT - HORIZON} fill="url(#ufuk-yer)" />
          <Line x1={0} x2={width} y1={HORIZON} y2={HORIZON} stroke={theme.fillStrong} strokeWidth={1} />
          {rows.map((r) => {
            const m = toMin(r.time);
            const on = r.state === 'next';
            const done = r.state === 'past' || r.state === 'now';
            return <Circle key={r.key} cx={path.x(m)} cy={path.y(m)} r={on ? 6 : 4.5} fill={done ? theme.accent : theme.bg} stroke={done || on ? theme.accent : theme.textMuted} strokeWidth={on ? 3 : 1.5} />;
          })}
        </Svg>
        <Animated.View style={[{ position: 'absolute', left: -19, top: -19, width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }, sun]}>
          <Animated.View style={[{ position: 'absolute', width: 38, height: 38, borderRadius: 19, backgroundColor: theme.accent + '66' }, halo]} />
          {day ? (
            <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: theme.accentSoft }} />
          ) : (
            <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.bg, borderWidth: 1.5, borderColor: theme.accent }}>
              <Icon name="moon" size={16} color={theme.accent} />
            </View>
          )}
        </Animated.View>
        <View style={{ position: 'absolute', left: 0, right: 0, top: HORIZON - 98 }}>
          <CenterCount c={c} size={Math.min(36, width * 0.098)} />
        </View>
      </View>
      <View style={{ paddingHorizontal: 8, paddingBottom: 12 }}>
        <TimesStrip rows={rows} width={width - 18} />
      </View>
    </View>
  );
}
