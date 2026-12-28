import { View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import { CenterCount, DIGITS, fit, rowLabel, useCountdown, type HomeViewProps } from './shared';

const HEIGHT = 336;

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
  const lamp = 116;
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
            <RadialGradient id="mihrap-isik" cx={cx} cy={lamp + 14} r={130} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={theme.accentSoft} stopOpacity={glow} />
              <Stop offset="1" stopColor={theme.accentSoft} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Path d={`${arch(cx, 6, half, 168, HEIGHT - 1)}Z`} fill={theme.glass} stroke={theme.accent} strokeWidth={2} />
          <Path d={arch(cx, 22, half - 13, 172, HEIGHT - 1)} fill="none" stroke={theme.accent} strokeOpacity={0.35} strokeWidth={1} />
          <Path d={`${arch(cx, 38, half - 26, 176, HEIGHT - 1)}Z`} fill="url(#mihrap-ic)" stroke={theme.accent} strokeOpacity={0.6} strokeWidth={1.2} />
          <Rect x={cx - 130} y={0} width={260} height={HEIGHT} fill="url(#mihrap-isik)" />
          <Line x1={cx} x2={cx} y1={40} y2={lamp - 14} stroke={theme.accent} strokeWidth={1.2} />
          <Circle cx={cx} cy={lamp - 14} r={2.6} fill={theme.accent} />
          <Path d={`M${cx - 9} ${lamp - 8}H${cx + 9}L${cx + 6} ${lamp}C${cx + 21} ${lamp + 8} ${cx + 17} ${lamp + 27} ${cx + 5} ${lamp + 31}H${cx - 5}C${cx - 17} ${lamp + 27} ${cx - 21} ${lamp + 8} ${cx - 6} ${lamp}Z`} fill={theme.accentSoft} fillOpacity={0.92} />
          <Path d={`M${cx - 7} ${lamp + 34}H${cx + 7}`} stroke={theme.accent} strokeWidth={2} strokeLinecap="round" />
        </Svg>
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
