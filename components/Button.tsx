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
      className={`flex-row items-center justify-center rounded-2xl px-4 py-3 ${disabled ? '' : 'active:opacity-80'} ${className}`}
      style={{
        backgroundColor: primary ? theme.accent : theme.fill,
        borderWidth: primary ? 0 : 1,
        borderColor: theme.glassBorder,
        ...(disabled ? { opacity: 0.4 } : null),
      }}
      accessibilityRole="button"
    >
      {icon ? (
        <View className="mr-2">
          <Ionicons name={icon} size={18} color={primary ? theme.onAccent : theme.text} />
        </View>
      ) : null}
      <Txt className="text-base font-semibold" style={{ color: primary ? theme.onAccent : theme.text }}>
        {label}
      </Txt>
    </Pressable>
  );
}
