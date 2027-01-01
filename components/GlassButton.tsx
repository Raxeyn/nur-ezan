import type { StyleProp, ViewStyle } from 'react-native';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { showIpucu } from '@/services/ipucu';
import { Glass, tint } from './Glass';
import { Icon, type IconName } from './Icon';
import { Springy } from './Springy';

/** Yuvarlak cam simge düğmesi. */
export function GlassButton({ icon, label, onPress, size = 44, active, disabled, outer }: { icon: IconName; label: string; onPress: () => void; size?: number; active?: boolean; disabled?: boolean; outer?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  const h = useHaptics();
  return (
    <Springy
      outer={[outer, disabled ? { opacity: 0.4 } : null]}
      disabled={disabled}
      hitSlop={6}
      onPress={() => {
        h.tap();
        onPress();
      }}
      onLongPress={() => showIpucu(label)}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: theme.fill, borderWidth: 1, borderColor: active ? tint(theme.accent, 0.6) : theme.glassBorder }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected: active }}
    >
      <Glass radius={size / 2} tone={active ? theme.accent : undefined} />
      <Icon name={icon} size={Math.round(size * 0.44)} color={theme.accent} />
    </Springy>
  );
}
