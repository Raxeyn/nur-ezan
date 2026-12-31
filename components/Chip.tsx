import { Pressable, View } from 'react-native';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { Glass, tint } from './Glass';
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
      className="flex-row items-center justify-center rounded-full px-3.5"
      style={{ minHeight: 36, overflow: 'hidden', backgroundColor: theme.fill, borderWidth: 1, borderColor: active ? tint(theme.accent, 0.6) : theme.glassBorder, opacity: disabled ? 0.4 : 1 }}
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled }}
    >
      <Glass radius={18} tone={active ? theme.accent : undefined} strength={0.28} />
      {color ? <View className="mr-1.5 h-3 w-3 rounded-full" style={{ backgroundColor: color, borderWidth: 1, borderColor: theme.fillStrong }} /> : null}
      <Txt className="text-sm font-semibold" style={{ color: active ? (theme.mode === 'light' ? theme.accent : theme.accentSoft) : theme.text }}>
        {label}
      </Txt>
    </Pressable>
  );
}
