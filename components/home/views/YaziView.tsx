import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { ProgressBar } from '@/components/ProgressBar';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import { DIGITS, rowLabel, useCountdown, type HomeViewProps } from './shared';

/** Yalnızca yazı: kart, simge ve çizim yok. Kalan süre ekran genişliğini doldurur. */
export function YaziView(props: HomeViewProps) {
  const { width, rows } = props;
  const theme = useTheme();
  const c = useCountdown(props);
  const huge = Math.min(width / 2.95, 140) / theme.fontScale;
  const first = useRef(true);
  useEffect(() => {
    first.current = false;
  }, []);
  return (
    <View>
      <View accessible accessibilityLabel={c.label}>
        <Txt allowFontScaling={false} style={{ fontSize: 34 / theme.fontScale, lineHeight: 42 / theme.fontScale, fontWeight: '700', letterSpacing: -0.6, color: theme.accent }}>
          {c.name} {c.hhmm}
        </Txt>
        <View style={{ flexDirection: 'row', height: huge * theme.fontScale * 1.08, overflow: 'hidden', marginLeft: -huge * theme.fontScale * 0.045 }}>
          {/* Değişen rakam alttan gelir; değişmeyen yerinde durur */}
          {[...`${c.h}:${c.m}`].map((ch, i) => (
            <Animated.View key={`${i}${ch}`} entering={props.motion ? FadeInDown.delay(first.current ? i * 80 : 0).duration(520) : undefined} style={{ marginRight: -huge * theme.fontScale * 0.045 }}>
              <Txt allowFontScaling={false} style={{ fontSize: huge, lineHeight: huge * 1.08, fontWeight: '800', ...DIGITS }}>
                {ch}
              </Txt>
            </Animated.View>
          ))}
        </View>
        <View className="mt-1 flex-row items-center">
          <View style={{ flex: 1 }}>
            <ProgressBar ratio={c.progress} height={4} />
          </View>
          <Txt variant="muted" className="ml-3" style={DIGITS}>
            {props.lite ? 'kaldı' : `${c.s} saniye`}
          </Txt>
        </View>
      </View>
      <View style={{ marginTop: 22 }}>
        {rows.map((r, i) => {
          const on = r.state === 'next';
          return (
            <Animated.View key={r.key} entering={props.motion ? FadeInDown.delay(300 + i * 60).duration(420) : undefined}>
              <View accessible accessibilityLabel={rowLabel(r)} className="flex-row items-baseline justify-between" style={{ paddingVertical: 7, borderTopWidth: 1, borderColor: theme.line, opacity: r.state === 'past' ? 0.42 : 1 }}>
              <Txt numberOfLines={1} style={{ fontSize: 24, lineHeight: 34, fontWeight: on ? '800' : '500', color: on ? theme.accent : theme.text }}>
                {r.label}
              </Txt>
              <Txt style={{ fontSize: 24, lineHeight: 34, fontWeight: on ? '800' : '500', color: on ? theme.accent : theme.text, ...DIGITS }}>{r.time}</Txt>
              </View>
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}
