import { ActivityIndicator, Pressable } from 'react-native';
import { useAudio } from '@/services/audioService';
import { useTheme } from '@/hooks/useTheme';
import { Icon } from './Icon';

/** Tek tip çal / durdur düğmesi. Durumu ortak oynatıcıdan okur: ses bitince ya da başka ses başlayınca kendiliğinden döner. */
export function PlayButton({ audioKey, label, onPress, size = 40, disabled }: { audioKey: string; label: string; onPress: () => void; size?: number; disabled?: boolean }) {
  const theme = useTheme();
  const audio = useAudio();
  const active = audio.key === audioKey && (audio.status === 'playing' || audio.status === 'loading');
  const loading = active && audio.status === 'loading';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      className="items-center justify-center active:opacity-70"
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: active ? theme.accent : theme.accent + '24', opacity: disabled ? 0.35 : 1 }}
      accessibilityRole="button"
      accessibilityLabel={active ? `${label}, durdur` : `${label}, dinle`}
      accessibilityState={{ busy: loading, disabled }}
    >
      {loading ? <ActivityIndicator size="small" color={theme.onAccent} /> : <Icon name={active ? 'stop' : 'play'} size={size * 0.4} color={active ? theme.onAccent : theme.accent} />}
    </Pressable>
  );
}
