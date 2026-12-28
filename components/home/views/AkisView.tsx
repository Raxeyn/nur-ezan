import { Fragment } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeInLeft, useAnimatedStyle } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { Txt } from '@/components/Txt';
import { PRAYER_ICONS, type PrayerKey } from '@/constants/prayers';
import { useLoop } from '@/hooks/useMotion';
import { useTheme } from '@/hooks/useTheme';
import { DIGITS, rowLabel, useCountdown, type HomeViewProps } from './shared';

const NODE = 34;

/** Günün zaman çizgisi: geri sayım, şu an bulunduğun iki vaktin arasında durur. */
export function AkisView(props: HomeViewProps) {
  const { rows, next, today } = props;
  const theme = useTheme();
  const c = useCountdown(props);
  const nextIndex = rows.findIndex((r) => r.state === 'next');
  // Yatsıdan sonra geri sayım listenin sonunda, yarının imsağından önce durur
  const tomorrow = !!next && !!today && next.day.date !== today.date;
  const wave = useLoop(props.motion, 2000, false);
  const ripple = useAnimatedStyle(() => ({ opacity: 0.6 * (1 - wave.value), transform: [{ scale: 1 + wave.value * 2.2 }] }));
  const big = 44 / theme.fontScale;

  const line = (color: string) => <View style={{ width: 3, flex: 1, borderRadius: 2, backgroundColor: color }} />;
  const node = (key: PrayerKey, label: string, time: string, on: boolean, done: boolean, a11y: string, i: number) => (
    <Animated.View entering={props.motion ? FadeInDown.delay(i * 70).duration(420) : undefined} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }} accessible accessibilityLabel={a11y}>
      <View style={{ width: NODE, height: NODE, borderRadius: NODE / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? theme.accent : done ? theme.accent + '2E' : theme.fill, borderWidth: 1, borderColor: on || done ? theme.accent : theme.glassBorder }}>
        <Icon name={PRAYER_ICONS[key]} size={17} color={on ? theme.onAccent : done ? theme.accent : theme.textMuted} />
      </View>
      <Txt className="ml-4 flex-1" numberOfLines={1} style={{ fontSize: on ? 21 : 17, fontWeight: on ? '700' : '500', color: on ? theme.accent : theme.text, opacity: done ? 0.6 : 1 }}>
        {label}
      </Txt>
      <Txt style={{ fontSize: on ? 21 : 17, fontWeight: '700', color: on ? theme.accent : theme.text, opacity: done ? 0.6 : 1, ...DIGITS }}>{time}</Txt>
    </Animated.View>
  );
  const nowBlock = (
    <Animated.View entering={props.motion ? FadeInLeft.delay(420).duration(600) : undefined} style={{ flexDirection: 'row' }} accessible accessibilityLabel={c.label}>
      <View style={{ width: NODE, alignItems: 'center' }}>
        <View style={{ width: 3, flex: Math.max(0.02, c.progress), backgroundColor: theme.accent }} />
        <View style={{ width: 13, height: 13 }}>
          <Animated.View style={[{ position: 'absolute', width: 13, height: 13, borderRadius: 7, backgroundColor: theme.accent }, ripple]} />
          <View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: theme.text, borderWidth: 3, borderColor: theme.accent }} />
        </View>
        <View style={{ width: 3, flex: Math.max(0.02, 1 - c.progress), backgroundColor: theme.fillStrong }} />
      </View>
      <View className="ml-4 flex-1" style={{ marginVertical: 6, paddingVertical: 14, paddingHorizontal: 18, borderRadius: 22, backgroundColor: theme.accent + '1F' }}>
        <Txt allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: big, lineHeight: big * 1.18, fontWeight: '700', letterSpacing: -0.5, ...DIGITS }}>
          {c.text}
        </Txt>
        <Txt variant="muted">
          {c.name} vaktine kaldı
        </Txt>
      </View>
    </Animated.View>
  );
  const gap = (done: boolean) => <View style={{ width: NODE, height: 16, alignItems: 'center' }}>{line(done ? theme.accent : theme.fillStrong)}</View>;

  return (
    <View style={{ paddingHorizontal: 4 }}>
      {rows.map((r, i) => (
        <Fragment key={r.key}>
          {i === nextIndex ? nowBlock : i > 0 ? gap(nextIndex === -1 || i < nextIndex) : null}
          {node(r.key, r.label, r.time, r.state === 'next', r.state === 'past' || r.state === 'now', rowLabel(r), i)}
        </Fragment>
      ))}
      {tomorrow && next ? (
        <>
          {nowBlock}
          {node(next.key, `Yarın ${c.name}`, c.hhmm, true, false, `Yarın ${c.name} ${c.hhmm}, sıradaki`, 7)}
        </>
      ) : null}
    </View>
  );
}
