import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { Txt } from './Txt';

/** − değer + : sayısal ayar (ör. widget saydamlığı). */
export function Stepper({ value, min, max, step, unit = '', onChange }: { value: number; min: number; max: number; step: number; unit?: string; onChange: (v: number) => void }) {
  const theme = useTheme();
  const h = useHaptics();
  const set = (v: number) => {
    const next = Math.min(max, Math.max(min, v));
    if (next !== value) {
      h.select();
      onChange(next);
    }
  };
  const btn = (icon: 'remove' | 'add', delta: number, disabled: boolean) => (
    <Pressable
      onPress={() => set(value + delta)}
      disabled={disabled}
      hitSlop={8}
      className="h-10 w-10 items-center justify-center rounded-full"
      style={{ backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder, opacity: disabled ? 0.35 : 1 }}
      accessibilityRole="button"
      accessibilityLabel={icon === 'add' ? 'Artır' : 'Azalt'}
    >
      <Ionicons name={icon} size={20} color={theme.text} />
    </Pressable>
  );
  return (
    <View className="flex-row items-center justify-between">
      {btn('remove', -step, value <= min)}
      <Txt className="text-lg font-semibold" style={{ fontVariant: ['tabular-nums'] }}>
        {value}
        {unit}
      </Txt>
      {btn('add', step, value >= max)}
    </View>
  );
}
