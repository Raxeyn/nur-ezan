import { View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { Txt } from '@/components/Txt';
import { useEnter, useLoop } from '@/hooks/useMotion';
import { useTheme } from '@/hooks/useTheme';
import { CenterCount, DIGITS, fit, rowLabel, useCountdown, type HomeViewProps } from './shared';

const HEIGHT = 336;
/** Kandilin asıldığı nokta ve gövdesinin oraya uzaklığı */
const PIVOT = 40;
const LAMP = 90;
/** Dış kemerin çizgi uzunluğundan büyük bir değer */
const ARCH = 1000;
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Sivri kemer: tepe noktası (cx, top), omuzlar aşağıda düz ayaklara iner. */
function arch(cx: number, top: number, half: number, spring: number, bottom: number) {
  return `M${cx - half} ${bottom}V${spring}C${cx - half} ${spring - half * 0.62} ${cx - half * 0.42} ${top + half * 0.34} ${cx} ${top}C${cx + half * 0.42} ${top + half * 0.34} ${cx + half} ${spring - half * 0.62} ${cx + half} ${spring}V${bottom}`;
}

/** Mihrap: iç içe kemerler, tepeden sarkan kandil; ışığı vakit yaklaştıkça artar. */
export function MihrapView(props: HomeViewProps) {
  const { width, rows } = props;
  const theme = useTheme();
  const c = useCountdown(props);
  const cx = width / 2;
  const half = Math.min(width / 2 - 2, 176);
  const enter = useEnter(props.motion, 1500, 100);
  const sway = useLoop(props.motion, 2400);
  const breath = useLoop(props.motion, 3100);
  const draw = useAnimatedProps(() => ({ strokeDashoffset: ARCH * (1 - enter.value) }));
  const swing = useAnimatedStyle(() => ({ transform: [{ rotate: `${(sway.value - 0.5) * 6 * enter.value}deg` }] }));
  const light = useAnimatedStyle(() => ({ opacity: enter.value * (0.78 + breath.value * 0.22), transform: [{ translateX: -(sway.value - 0.5) * 8 }] }));
  const glow = 0.28 + c.progress * 0.4;
  return (
    <View>
      <View accessible accessibilityLabel={c.label} style={{ height: HEIGHT }}>
        <Svg width={width} height={HEIGHT} style={{ position: 'absolute' }}>
          <Defs>
            <LinearGradient id="mihrap-ic" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme.accent} stopOpacity={0.2} />
              <Stop offset="1" stopColor={theme.accent} stopOpacity={0.03} />
            </LinearGradient>
          </Defs>
          <Path d={`${arch(cx, 6, half, 168, HEIGHT - 1)}Z`} fill={theme.glass} />
          <AnimatedPath d={arch(cx, 6, half, 168, HEIGHT - 1)} fill="none" stroke={theme.accent} strokeWidth={2} strokeDasharray={`${ARCH} ${ARCH}`} animatedProps={draw} />
          <Path d={arch(cx, 22, half - 13, 172, HEIGHT - 1)} fill="none" stroke={theme.accent} strokeOpacity={0.35} strokeWidth={1} />
          <Path d={`${arch(cx, 38, half - 26, 176, HEIGHT - 1)}Z`} fill="url(#mihrap-ic)" stroke={theme.accent} strokeOpacity={0.6} strokeWidth={1.2} />
        </Svg>
        <Animated.View style={[{ position: 'absolute', left: cx - 130, top: PIVOT + LAMP - 130 }, light]}>
          <Svg width={260} height={260}>
            <Defs>
              <RadialGradient id="mihrap-isik" cx="0.5" cy="0.5" r="0.5">
                <Stop offset="0" stopColor={theme.accentSoft} stopOpacity={glow} />
                <Stop offset="1" stopColor={theme.accentSoft} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={130} cy={130} r={130} fill="url(#mihrap-isik)" />
          </Svg>
        </Animated.View>
        {/* Kandil: zincirin asıldığı yerden hafifçe salınır */}
        <Animated.View style={[{ position: 'absolute', left: cx - 30, top: PIVOT, width: 60, height: LAMP + 30, transformOrigin: '50% 0%' }, swing]}>
          <Svg width={60} height={LAMP + 30}>
            <Line x1={30} x2={30} y1={0} y2={LAMP - 28} stroke={theme.accent} strokeWidth={1.2} />
            <Circle cx={30} cy={LAMP - 28} r={2.6} fill={theme.accent} />
            <Path d={`M21 ${LAMP - 22}H39L36 ${LAMP - 14}C51 ${LAMP - 6} 47 ${LAMP + 13} 35 ${LAMP + 17}H25C13 ${LAMP + 13} 9 ${LAMP - 6} 24 ${LAMP - 14}Z`} fill={theme.accentSoft} fillOpacity={0.92} />
            <Path d={`M23 ${LAMP + 20}H37`} stroke={theme.accent} strokeWidth={2} strokeLinecap="round" />
          </Svg>
        </Animated.View>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 178 }}>
          <CenterCount c={c} size={46} />
        </View>
      </View>
      {/* Eşik: vakitler kemerin altında iki sıra */}
      <View style={{ alignSelf: 'center', width: half * 2 + 2, borderWidth: 2, borderColor: theme.accent, borderBottomLeftRadius: 14, borderBottomRightRadius: 14, backgroundColor: theme.glass, flexDirection: 'row', flexWrap: 'wrap', marginTop: -2 }}>
        {rows.map((r, i) => {
          const on = r.state === 'next';
          return (
            <View
              key={r.key}
              accessible
              accessibilityLabel={rowLabel(r)}
              style={{ width: '33.333%', alignItems: 'center', paddingVertical: 11, borderLeftWidth: i % 3 ? 1 : 0, borderTopWidth: i > 2 ? 1 : 0, borderColor: theme.accent + '33', backgroundColor: on ? theme.accent + '26' : 'transparent' }}
            >
              <Txt numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontSize: fit(theme, 13), color: on ? theme.accent : theme.textMuted }}>
                {r.label}
              </Txt>
              <Txt maxFontSizeMultiplier={1.15} style={{ fontSize: fit(theme, 18), fontWeight: '700', color: on ? theme.accent : theme.text, opacity: r.state === 'past' ? 0.55 : 1, ...DIGITS }}>
                {r.time}
              </Txt>
            </View>
          );
        })}
      </View>
    </View>
  );
}
