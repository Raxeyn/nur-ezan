import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { Txt } from '@/components/Txt';
import { useEnter } from '@/hooks/useMotion';
import { useTheme } from '@/hooks/useTheme';
import { dayOfYear } from '@/services/dayGeometry';
import { DIGITS, fit, fitTime, rowLabel, useCountdown, type HomeViewProps } from './shared';

const PAPER = '#FFFFFF';
const INK = '#16181D';
const SOFT = '#5C6068';
const RED = '#C8102E';
const MONTH = new Intl.DateTimeFormat('tr-TR', { month: 'long' });
const WEEKDAY = new Intl.DateTimeFormat('tr-TR', { weekday: 'long' });

/** Duvar takvimi yaprağı: her temada beyaz kâğıt; pazar günleri rakam kırmızı basılır. */
export function TakvimView(props: HomeViewProps) {
  const { width, today, rows } = props;
  const theme = useTheme();
  const c = useCountdown(props);
  const [head, setHead] = useState(0);
  const [torn, setTorn] = useState(!props.motion);
  const yesterday = new Date(c.now.getFullYear(), c.now.getMonth(), c.now.getDate() - 1);
  const fall = useEnter(props.motion, 1000, 700);
  const tear = useAnimatedStyle(() => ({
    opacity: head ? interpolate(fall.value, [0, 0.6, 1], [1, 1, 0]) : 0,
    transform: [{ translateY: fall.value * fall.value * 260 }, { translateX: -fall.value * 40 }, { rotate: `${-fall.value * 17}deg` }],
  }));
  useEffect(() => {
    if (torn) return;
    const t = setTimeout(() => setTorn(true), 1900);
    return () => clearTimeout(t);
  }, [torn]);
  return (
    <View style={{ paddingBottom: 12 }}>
      {/* Alttaki yapraklar */}
      <View style={{ position: 'absolute', left: 14, right: 14, top: 30, bottom: 0, borderRadius: 10, backgroundColor: '#B9BCC4' }} />
      <View style={{ position: 'absolute', left: 7, right: 7, top: 30, bottom: 6, borderRadius: 10, backgroundColor: '#DDDFE4' }} />
      <View>
        <View onLayout={(e) => setHead(e.nativeEvent.layout.height)} style={{ zIndex: 2, borderTopLeftRadius: 10, borderTopRightRadius: 10, overflow: 'hidden', backgroundColor: RED, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Txt numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontSize: fit(theme, 21), fontWeight: '800', color: '#FFFFFF' }}>
            {MONTH.format(c.now)} {c.now.getFullYear()}
          </Txt>
          {today ? (
            <Txt numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: fit(theme, 14), color: '#FFFFFF' }}>
              {today.hijri.day} {today.hijri.monthName} {today.hijri.year}
            </Txt>
          ) : null}
          {/* Koparma yeri */}
          <View style={{ position: 'absolute', left: 6, right: 6, bottom: -5, flexDirection: 'row', justifyContent: 'space-around' }}>
            {Array.from({ length: Math.floor(width / 26) }, (_, i) => (
              <View key={i} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: PAPER }} />
            ))}
          </View>
        </View>
        <Sheet date={c.now} width={width}>
        <View style={{ flexDirection: 'row', marginTop: 14, marginHorizontal: 12, borderWidth: 1.5, borderColor: INK }}>
          {rows.map((r, i) => {
            const on = r.state === 'next';
            return (
              <View key={r.key} accessible accessibilityLabel={rowLabel(r)} style={{ flex: 1, alignItems: 'center', paddingVertical: 7, borderLeftWidth: i ? 1 : 0, borderColor: '#C9CCD2', backgroundColor: on ? RED : 'transparent' }}>
                <Txt numberOfLines={1} maxFontSizeMultiplier={1.05} style={{ fontSize: fitTime(theme, 12, (width - 27) / 6), color: on ? '#FFFFFF' : SOFT }}>
                  {r.label}
                </Txt>
                <Txt numberOfLines={1} maxFontSizeMultiplier={1.05} style={{ fontSize: fitTime(theme, 15, (width - 27) / 6), fontWeight: '800', color: on ? '#FFFFFF' : INK, ...DIGITS }}>
                  {r.time}
                </Txt>
              </View>
            );
          })}
        </View>
        <View accessible accessibilityLabel={c.label} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: 18, paddingTop: 10, paddingBottom: 14 }}>
          <Txt numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: fit(theme, 16), fontWeight: '600', color: INK }}>
            {c.name} vaktine
          </Txt>
          <Txt allowFontScaling={false} style={{ fontSize: 28 / theme.fontScale, lineHeight: 36 / theme.fontScale, fontWeight: '800', color: RED, ...DIGITS }}>
            {c.text}
          </Txt>
        </View>
        </Sheet>
        {/* Dünün yaprağı kopup düşer */}
        {torn ? null : (
          <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, top: head, zIndex: 1, transformOrigin: '100% 0%' }, tear]}>
            <Sheet date={yesterday} width={width} fill />
          </Animated.View>
        )}
      </View>
    </View>
  );
}

/** Yaprağın kırmızı başlığın altındaki kısmı: koparma yeri, gün rakamı ve altındaki bilgiler. */
function Sheet({ date, width, fill, children }: { date: Date; width: number; fill?: boolean; children?: ReactNode }) {
  const theme = useTheme();
  const y = dayOfYear(date);
  const numeral = Math.min(width * 0.46, 176) / theme.fontScale;
  return (
    <View style={{ flex: fill ? 1 : undefined, borderBottomLeftRadius: 10, borderBottomRightRadius: 10, backgroundColor: PAPER }}>
      <View style={{ alignItems: 'center', paddingTop: 6 }}>
        <Txt allowFontScaling={false} style={{ fontSize: numeral, lineHeight: numeral * 1.05, fontWeight: '900', letterSpacing: -numeral * theme.fontScale * 0.04, color: date.getDay() === 0 ? RED : INK, ...DIGITS }}>
            {date.getDate()}
        </Txt>
        <Txt maxFontSizeMultiplier={1.15} style={{ fontSize: fit(theme, 25), lineHeight: fit(theme, 32), fontWeight: '800', color: INK }}>
            {WEEKDAY.format(date)}
        </Txt>
        <Txt maxFontSizeMultiplier={1.15} style={{ fontSize: fit(theme, 13), color: SOFT }}>
            Yılın {y.day}. günü, {y.left > 0 ? `kalan ${y.left}` : 'son gün'}
        </Txt>
      </View>
      {children}
    </View>
  );
}
