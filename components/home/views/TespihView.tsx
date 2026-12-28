import { View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, Line, Path, RadialGradient, Stop } from 'react-native-svg';
import { useTheme } from '@/hooks/useTheme';
import { CenterCount, TimesStrip, useCountdown, type HomeViewProps } from './shared';

const BEADS = 33;
const R = 128;
const TOP = 14;
const HEIGHT = TOP + R * 2 + 62;
/** İmamenin iki yanında bırakılan açıklık (derece) */
const GAP = 16;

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
            return <Circle key={i} cx={p.x} cy={p.y} r={10.2} fill={i < filled ? 'url(#tane-dolu)' : 'url(#tane-bos)'} />;
          })}
          {/* Nişaneler: her 11 tanede bir */}
          {[10.5, 21.5].map((i) => {
            const p = at(beadDeg(i), R + 15);
            return <Circle key={i} cx={p.x} cy={p.y} r={3.2} fill={theme.accent} />;
          })}
          {/* İmame ve püskül */}
          <Ellipse cx={cx} cy={foot + 12} rx={7} ry={17} fill="url(#tane-dolu)" />
          <Circle cx={cx} cy={foot + 32} r={4} fill={theme.accent} />
          {[-7, -3.5, 0, 3.5, 7].map((d) => (
            <Line key={d} x1={cx + d * 0.25} y1={foot + 35} x2={cx + d} y2={foot + 59} stroke={theme.accent} strokeWidth={1.8} strokeLinecap="round" />
          ))}
          <Path d={`M${cx - 4} ${foot + 40}H${cx + 4}`} stroke={theme.accentSoft} strokeWidth={2} />
        </Svg>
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
