import { Pressable, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useTheme } from '@/hooks/useTheme';
import { pauseSound, resumeSound, stopSound, useAudio } from '@/services/audioService';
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

export function MiniPlayer({ bottom }: { bottom: number }) {
  const theme = useTheme();
  const audio = useAudio();
  const visible = useMiniPlayerVisible();
  if (!visible) return null;
  const paused = audio.status === 'paused';
  return (
    <Animated.View entering={FadeInDown.duration(220)} exiting={FadeOutDown.duration(160)} style={{ position: 'absolute', left: 10, right: 10, bottom }}>
      <View className="flex-row items-center pl-3 pr-1" style={{ height: 58, borderRadius: 20, backgroundColor: theme.gradient[2], borderWidth: 1, borderColor: theme.accent + '55' }}>
        <View className="h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: theme.accent + '24' }}>
          <Icon name={audio.key?.startsWith('radyo:') ? 'radio-outline' : 'book-outline'} size={18} color={theme.accent} />
        </View>
        <View className="ml-3 flex-1">
          <Txt className="text-sm font-semibold" numberOfLines={1}>
            {audio.title}
          </Txt>
          <Txt variant="small" numberOfLines={1}>
            {audio.status === 'loading' ? 'Bağlanıyor…' : paused ? 'Duraklatıldı' : audio.subtitle}
          </Txt>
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
