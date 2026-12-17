import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { Txt } from './Txt';

export function Button({ label, onPress, icon, variant = 'primary', className = '', disabled }: { label: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap; variant?: 'primary' | 'ghost'; className?: string; disabled?: boolean }) {
  const theme = useTheme();
  const h = useHaptics();
  const primary = variant === 'primary';
  return (
    <Pressable
      disabled={disabled}
      onPress={() => {
        h.tap();
        onPress();
      }}
      className={`flex-row items-center justify-center rounded-2xl px-4 py-3 ${className}`}
      style={({ pressed }) => ({
        backgroundColor: primary ? theme.accent : 'rgba(255,255,255,0.07)',
        borderWidth: primary ? 0 : 1,
        borderColor: theme.glassBorder,
        opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
      })}
      accessibilityRole="button"
    >
      {icon ? (
        <View className="mr-2">
          <Ionicons name={icon} size={18} color={primary ? '#1A1206' : theme.text} />
        </View>
      ) : null}
      <Txt className="text-base font-semibold" style={{ color: primary ? '#1A1206' : theme.text }}>
        {label}
      </Txt>
    </Pressable>
  );
}
