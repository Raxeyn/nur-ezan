import { View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Icon } from '@/components/Icon';
import { useTheme } from '@/hooks/useTheme';
import { sunPath, toMin, tracePath } from '@/services/dayGeometry';
import { CenterCount, TimesStrip, useCountdown, type HomeViewProps } from './shared';

const TOP = 34;
const RISE = 158;
const DEPTH = 34;
const HORIZON = TOP + RISE;
const HEIGHT = HORIZON + DEPTH + 16;

/** Güneş ufuktan doğar, gün boyu yükselip batar; vakitler yolun üstündeki duraklardır. */
export function UfukView(props: HomeViewProps) {
  const { width, today, rows } = props;
  const theme = useTheme();
  const c = useCountdown(props);
  if (!today) return null;
  const path = sunPath(today.times, width, HORIZON, RISE, DEPTH);
  const x = path.x(c.min);
  const y = path.y(c.min);
  const day = c.min >= toMin(today.times.gunes) && c.min < toMin(today.times.aksam);
  const now = Math.min(path.end, Math.max(path.start, c.min));
  return (
    <View style={{ borderRadius: 30, overflow: 'hidden', borderWidth: 1, borderColor: theme.glassBorder, backgroundColor: theme.glass }}>
      <View accessible accessibilityLabel={c.label} style={{ height: HEIGHT }}>
        {/* Işık, alttaki vakit satırının arkasında da yumuşakça sürer */}
        <Svg width={width} height={HEIGHT + 90} style={{ position: 'absolute' }}>
          <Defs>
            <RadialGradient id="ufuk-isik" cx={x} cy={y} r={150} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={theme.accent} stopOpacity={0.42} />
              <Stop offset="0.35" stopColor={theme.accent} stopOpacity={0.13} />
              <Stop offset="1" stopColor={theme.accent} stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id="ufuk-yer" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme.bg} stopOpacity={theme.mode === 'light' ? 0.5 : 0.75} />
              <Stop offset="1" stopColor={theme.bg} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect width={width} height={HEIGHT + 90} fill="url(#ufuk-isik)" />
          <Path d={tracePath(path, path.start, path.end)} stroke={theme.fillStrong} strokeWidth={2} fill="none" />
          <Path d={tracePath(path, path.start, now)} stroke={theme.accent} strokeWidth={3} strokeLinecap="round" fill="none" />
          <Rect y={HORIZON} width={width} height={HEIGHT - HORIZON} fill="url(#ufuk-yer)" />
          <Line x1={0} x2={width} y1={HORIZON} y2={HORIZON} stroke={theme.fillStrong} strokeWidth={1} />
          {rows.map((r) => {
            const m = toMin(r.time);
            const on = r.state === 'next';
            const done = r.state === 'past' || r.state === 'now';
            return <Circle key={r.key} cx={path.x(m)} cy={path.y(m)} r={on ? 6 : 4.5} fill={done ? theme.accent : theme.bg} stroke={done || on ? theme.accent : theme.textMuted} strokeWidth={on ? 3 : 1.5} />;
          })}
          {day ? (
            <>
              <Circle cx={x} cy={y} r={19} fill={theme.accent} fillOpacity={0.2} />
              <Circle cx={x} cy={y} r={11} fill={theme.accentSoft} />
            </>
          ) : (
            <Circle cx={x} cy={y} r={16} fill={theme.bg} stroke={theme.accent} strokeWidth={1.5} />
          )}
        </Svg>
        {day ? null : (
          <View style={{ position: 'absolute', left: x - 8, top: y - 8 }}>
            <Icon name="moon" size={16} color={theme.accent} />
          </View>
        )}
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
