import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useMotion } from '@/hooks/useMotion';

const SPRING = { damping: 16, stiffness: 320, mass: 0.6 };

/** Basınca hafifçe içeri çöken dokunma alanı. outer: yerleşim (flex, genişlik), style: görünüm. */
export function Springy({ children, outer, style, ...rest }: Omit<PressableProps, 'style' | 'children'> & { children: ReactNode; outer?: StyleProp<ViewStyle>; style?: StyleProp<ViewStyle> }) {
  const motion = useMotion();
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const to = (v: number) => {
    if (motion) scale.value = withSpring(v, SPRING);
  };
  return (
    <Animated.View style={[outer, anim]}>
      <Pressable {...rest} onPressIn={() => to(0.95)} onPressOut={() => to(1)} style={style}>
        {children}
      </Pressable>
    </Animated.View>
  );
}
