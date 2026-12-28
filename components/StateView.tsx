import { ActivityIndicator, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

/** Yükleniyor / boş / hata ekranlarının ortak görünümü. */
export function StateView({ kind, title, message, icon, action }: { kind: 'loading' | 'empty' | 'error'; title: string; message?: string; icon?: IconName; action?: { label: string; onPress: () => void } }) {
  const theme = useTheme();
  return (
    <View className="items-center px-6 py-10" accessibilityLiveRegion="polite">
      {kind === 'loading' ? (
        <ActivityIndicator color={theme.accent} size="large" />
      ) : (
        <View className="h-16 w-16 items-center justify-center rounded-full" style={{ backgroundColor: theme.accent + '1F' }}>
          <Icon name={icon ?? (kind === 'error' ? 'offline' : 'search')} size={28} color={theme.accent} />
        </View>
      )}
      <Txt className="mt-4 text-center font-semibold">{title}</Txt>
      {message ? (
        <Txt variant="muted" className="mt-1 text-center">
          {message}
        </Txt>
      ) : null}
      {action ? <Button className="mt-5" variant="ghost" icon="refresh" label={action.label} onPress={action.onPress} /> : null}
    </View>
  );
}
