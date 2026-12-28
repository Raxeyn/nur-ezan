import { View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { Icon } from '@/components/Icon';
import { Txt } from '@/components/Txt';
import { PRAYER_ICONS } from '@/constants/prayers';
import { useEnter, useLoop } from '@/hooks/useMotion';
import { useTheme } from '@/hooks/useTheme';
import { dialArc, dialPoint, toMin } from '@/services/dayGeometry';
import { CenterCount, DIGITS, rowLabel, useCountdown, type HomeViewProps } from './shared';

const LABEL_W = 62;

/** Usturlap gibi: 24 saatlik kadranda altı vakit, aralarındaki dilimler ve şu anı gösteren ibre. */
export function KadranView(props: HomeViewProps) {
  const theme = useTheme();
  const c = useCountdown(props);
  const size = Math.min(props.width, 380);
  const mid = size / 2;
  const r = mid - 66;
  const rows = props.rows.filter((x) => x.time !== '--:--');
  const enter = useEnter(props.motion, 1500, 150);
  const wave = useLoop(props.motion, 2400, false);
  const angle = ((c.min - 720) / 1440) * 360;
  const hand = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle - 200 * (1 - enter.value)}deg` }] }));
  const ripple = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - wave.value), transform: [{ scale: 1 + wave.value * 1.1 }] }));
  // Yatsı dilimi gece yarısını aşıp imsağa kadar sürer; imsaktan önce de "şimdi" yatsıdır
  const active = rows.findIndex((x) => x.state === 'now');
  const activeIndex = active >= 0 ? active : rows.length - 1;
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: size, height: size, marginBottom: -30 }}>
        <Svg width={size} height={size} style={{ position: 'absolute' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Circle cx={mid} cy={mid} r={r + 13} fill={theme.glass} stroke={theme.glassBorder} />
          {Array.from({ length: 48 }, (_, i) => {
            const hour = i % 2 === 0;
            const a = dialPoint(i * 30, r - 13, mid);
            const b = dialPoint(i * 30, r - (i % 12 === 0 ? 24 : hour ? 20 : 16), mid);
            return <Line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={i % 12 === 0 ? theme.accent : theme.textMuted} strokeOpacity={i % 12 === 0 ? 1 : hour ? 0.6 : 0.3} strokeWidth={i % 12 === 0 ? 2 : 1} />;
          })}
          {rows.map((row, i) => {
            const from = toMin(row.time);
            const to = toMin(rows[(i + 1) % rows.length].time);
            // Dilim uçlarında simge düğümlerine yer kalır
            return <Path key={row.key} d={dialArc(from + 26, to - 26, r, mid)} stroke={i === activeIndex ? theme.accent : theme.fillStrong} strokeWidth={i === activeIndex ? 7 : 3} strokeLinecap="round" fill="none" />;
          })}
        </Svg>
        {/* İbre: açılışta bir önceki geceden şu ana süpürür */}
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, hand]}>
          <Svg width={size} height={size}>
            <Line x1={mid} y1={mid - r + 34} x2={mid} y2={mid - r} stroke={theme.text} strokeWidth={2.5} strokeLinecap="round" />
            <Circle cx={mid} cy={mid - r} r={6} fill={theme.text} stroke={theme.bg} strokeWidth={2} />
          </Svg>
        </Animated.View>
        {rows.map((row) => {
          const p = dialPoint(toMin(row.time), r, mid);
          const u = dialPoint(toMin(row.time), 1, 0);
          // Yazı yatayda daha geniş: yanlarda biraz daha uzağa
          const out = { x: p.x + u.x * 50, y: p.y + u.y * 33 };
          const on = row.state === 'next';
          const color = on ? theme.accent : theme.text;
          return (
            <View key={row.key} style={{ position: 'absolute', left: 0, top: 0 }} accessible accessibilityLabel={rowLabel(row)}>
              {on ? <Animated.View style={[{ position: 'absolute', left: p.x - 13, top: p.y - 13, width: 26, height: 26, borderRadius: 13, backgroundColor: theme.accent }, ripple]} /> : null}
              <View style={{ position: 'absolute', left: p.x - 13, top: p.y - 13, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? theme.accent : theme.bg, borderWidth: 1.5, borderColor: on ? theme.accent : theme.fillStrong }}>
                <Icon name={PRAYER_ICONS[row.key]} size={14} color={on ? theme.onAccent : theme.textMuted} />
              </View>
              <View style={{ position: 'absolute', left: Math.min(size - LABEL_W, Math.max(0, out.x - LABEL_W / 2)), top: out.y - 17, width: LABEL_W, alignItems: 'center' }}>
                <Txt allowFontScaling={false} numberOfLines={1} style={{ fontSize: 11.5 / theme.fontScale, lineHeight: 15 / theme.fontScale, color: on ? theme.accent : theme.textMuted }}>
                  {row.label}
                </Txt>
                <Txt allowFontScaling={false} style={{ fontSize: 14 / theme.fontScale, lineHeight: 18 / theme.fontScale, fontWeight: '700', color, ...DIGITS }}>
                  {row.time}
                </Txt>
              </View>
            </View>
          );
        })}
        <View accessible accessibilityLabel={c.label} style={{ position: 'absolute', left: 70, right: 70, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <CenterCount c={c} size={Math.min(32, size * 0.088)} />
        </View>
      </View>
    </View>
  );
}
