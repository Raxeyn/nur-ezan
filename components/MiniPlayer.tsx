import { useEffect } from 'react';
import { Image, Pressable, View } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeInDown, FadeOutDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import { useMotion } from '@/hooks/useMotion';
import { useTheme } from '@/hooks/useTheme';
import { pauseSound, resumeSound, stopSound, useAudio } from '@/services/audioService';
import { coverFor } from '@/services/coverArt';
import { Icon } from './Icon';
import { Txt } from './Txt';

/** Mini oynatıcının sayfa altında kapladığı yer */
export const MINI_PLAYER_SPACE = 68;
const GLOBAL_KEYS = ['radyo:', 'kuran:'];

/** Radyo ve tilavet başka sayfaya geçince de sürer; denetimi her yerde görünür. */
export function useMiniPlayerVisible(): boolean {
  const { key, status } = useAudio();
  return status !== 'idle' && status !== 'error' && GLOBAL_KEYS.some((p) => key?.startsWith(p));
}

/** Ses çalarken oynayan ses çizgisi */
function Bar({ on, delay }: { on: boolean; delay: number }) {
  const theme = useTheme();
  const v = useSharedValue(0.3);
  useEffect(() => {
    if (on) v.value = withDelay(delay, withRepeat(withTiming(1, { duration: 420, easing: Easing.inOut(Easing.sin) }), -1, true));
    else v.value = withTiming(0.3, { duration: 200 });
    return () => cancelAnimation(v);
  }, [on, delay, v]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: v.value }] }));
  return <Animated.View style={[{ width: 3, height: 18, borderRadius: 2, marginLeft: 3, backgroundColor: theme.accent }, style]} />;
}

export function MiniPlayer({ bottom }: { bottom: number }) {
  const theme = useTheme();
  const audio = useAudio();
  const motion = useMotion();
  const visible = useMiniPlayerVisible();
  if (!visible) return null;
  const paused = audio.status === 'paused';
  const moving = motion && audio.status === 'playing';
  return (
    <Animated.View entering={FadeInDown.duration(220)} exiting={FadeOutDown.duration(160)} style={{ position: 'absolute', left: 10, right: 10, bottom }}>
      <View className="flex-row items-center pl-2 pr-1" style={{ height: 58, borderRadius: 20, backgroundColor: theme.gradient[2], borderWidth: 1, borderColor: theme.accent + '55' }}>
        <Image source={coverFor(audio.key)} style={{ width: 42, height: 42, borderRadius: 13 }} accessible={false} />
        <View className="ml-3 flex-1">
          <Txt className="text-sm font-semibold" numberOfLines={1}>
            {audio.title}
          </Txt>
          <Txt variant="small" numberOfLines={1}>
            {audio.status === 'loading' ? 'Bağlanıyor…' : paused ? 'Duraklatıldı' : audio.subtitle}
          </Txt>
        </View>
        <View className="mr-1 flex-row items-center" importantForAccessibility="no-hide-descendants">
          <Bar on={moving} delay={0} />
          <Bar on={moving} delay={160} />
          <Bar on={moving} delay={320} />
        </View>
        <Pressable onPress={paused ? resumeSound : pauseSound} disabled={audio.status === 'loading'} className="h-12 w-11 items-center justify-center" accessibilityRole="button" accessibilityLabel={paused ? 'Devam et' : 'Duraklat'}>
          <Icon name={paused ? 'play' : 'pause'} size={20} color={theme.text} />
        </Pressable>
        <Pressable onPress={() => stopSound()} className="h-12 w-11 items-center justify-center" accessibilityRole="button" accessibilityLabel="Kapat">
          <Icon name="close" size={20} color={theme.textMuted} />
        </Pressable>
      </View>
    </Animated.View>
  );
}
