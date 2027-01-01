import { Pressable, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { opaque } from '@/constants/theme';
import { useMotion } from '@/hooks/useMotion';
import { useTheme } from '@/hooks/useTheme';
import { hideIpucu, useIpucu } from '@/services/ipucu';
import { tint } from './Glass';
import { Txt } from './Txt';

/** Açıklama balonu: sekme çubuğunun üstünde durur, dokununca kapanır. */
export function IpucuBalonu() {
  const tip = useIpucu();
  const theme = useTheme();
  const motion = useMotion();
  const insets = useSafeAreaInsets();
  if (!tip) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 18, right: 18, bottom: Math.max(insets.bottom, 10) + 84, alignItems: 'center' }}>
      <Animated.View key={tip.key} entering={motion ? FadeInDown.duration(180) : undefined} exiting={motion ? FadeOut.duration(140) : undefined} accessibilityLiveRegion="polite">
        <Pressable onPress={hideIpucu} style={{ maxWidth: 420, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 20, backgroundColor: opaque(theme.surface), borderWidth: 1, borderColor: tint(theme.accent, 0.5) }}>
          <Txt className="font-semibold">{tip.title}</Txt>
          {tip.text ? (
            <Txt variant="small" className="mt-0.5">
              {tip.text}
            </Txt>
          ) : null}
        </Pressable>
      </Animated.View>
    </View>
  );
}
