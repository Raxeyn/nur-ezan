import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useMotion } from '@/hooks/useMotion';
import { useTheme } from '@/hooks/useTheme';

/** İlerleme çubuğu: açılışta ve değer değişince dolarak gelir. */
export function ProgressBar({ ratio, height = 5 }: { ratio: number; height?: number }) {
  const theme = useTheme();
  const motion = useMotion();
  const v = useSharedValue(motion ? 0 : ratio);
  useEffect(() => {
    v.value = motion ? withTiming(ratio, { duration: 900, easing: Easing.out(Easing.cubic) }) : ratio;
  }, [ratio, motion, v]);
  const fill = useAnimatedStyle(() => ({ width: `${v.value * 100}%` }));
  return (
    <View style={{ height, borderRadius: height / 2, overflow: 'hidden', backgroundColor: theme.fillStrong }}>
      <Animated.View style={[{ height, borderRadius: height / 2, backgroundColor: theme.accent }, fill]} />
    </View>
  );
}
