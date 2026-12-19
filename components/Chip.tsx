import { Pressable, View } from 'react-native';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { Txt } from './Txt';

/** Seçilebilir küçük hap düğme; isteğe bağlı renk noktası ile. */
export function Chip({ label, active, onPress, color, disabled }: { label: string; active: boolean; onPress: () => void; color?: string; disabled?: boolean }) {
  const theme = useTheme();
  const h = useHaptics();
  return (
    <Pressable
      disabled={disabled}
      onPress={() => {
        h.select();
        onPress();
      }}
      className="flex-row items-center rounded-full px-3 py-1.5"
      style={{ backgroundColor: active ? theme.accent : theme.fill, borderWidth: 1, borderColor: active ? theme.accent : theme.glassBorder, opacity: disabled ? 0.4 : 1 }}
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled }}
    >
      {color ? <View className="mr-1.5 h-3 w-3 rounded-full" style={{ backgroundColor: color, borderWidth: 1, borderColor: theme.fillStrong }} /> : null}
      <Txt className="text-xs font-semibold" style={{ color: active ? theme.onAccent : theme.text }}>
        {label}
      </Txt>
    </Pressable>
  );
}
