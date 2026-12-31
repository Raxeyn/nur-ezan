import { View } from 'react-native';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { Glass, tint } from './Glass';
import { Icon, type IconName } from './Icon';
import { Springy } from './Springy';
import { Txt } from './Txt';

const RADIUS = 20;

/** Cam düğme. primary: vurgu renginde cam; ghost: renksiz cam. */
export function Button({ label, onPress, icon, variant = 'primary', className = '', disabled }: { label: string; onPress: () => void; icon?: IconName; variant?: 'primary' | 'ghost'; className?: string; disabled?: boolean }) {
  const theme = useTheme();
  const h = useHaptics();
  const primary = variant === 'primary';
  const ink = primary ? (theme.mode === 'light' ? theme.accent : theme.accentSoft) : theme.text;
  return (
    <View className={className} style={disabled ? { opacity: 0.4 } : null}>
      <Springy
        disabled={disabled}
        onPress={() => {
          h.tap();
          onPress();
        }}
        style={{
          minHeight: 50,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 18,
          paddingVertical: 12,
          borderRadius: RADIUS,
          overflow: 'hidden',
          backgroundColor: primary ? 'transparent' : theme.fill,
          borderWidth: 1,
          borderColor: primary ? tint(theme.accent, 0.55) : theme.glassBorder,
        }}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
      >
        <Glass radius={RADIUS} tone={primary ? theme.accent : undefined} strength={0.3} />
        {icon ? (
          <View className="mr-2">
            <Icon name={icon} size={19} color={ink} />
          </View>
        ) : null}
        <Txt className="shrink text-center font-semibold" numberOfLines={2} style={{ color: ink }}>
          {label}
        </Txt>
      </Springy>
    </View>
  );
}
