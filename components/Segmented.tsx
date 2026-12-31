import { Pressable, View } from 'react-native';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { Glass, tint } from './Glass';
import { Txt } from './Txt';

export function Segmented<T extends string>({ options, value, onChange }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const theme = useTheme();
  const h = useHaptics();
  return (
    <View className="flex-row p-1" style={{ borderRadius: 20, overflow: 'hidden', backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder }}>
      {options.map((o) => {
        const active = o.id === value;
        return (
          <Pressable
            key={o.id}
            onPress={() => {
              h.select();
              onChange(o.id);
            }}
            className="flex-1 items-center justify-center py-2.5"
            style={{ borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: active ? tint(theme.accent, 0.5) : 'transparent' }}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            {active ? <Glass radius={16} tone={theme.accent} strength={0.28} /> : null}
            <Txt className="text-center text-sm font-semibold" style={{ color: active ? (theme.mode === 'light' ? theme.accent : theme.accentSoft) : theme.textMuted }}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
