import { Pressable, View } from 'react-native';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { Txt } from './Txt';

export function Segmented<T extends string>({ options, value, onChange }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const theme = useTheme();
  const h = useHaptics();
  return (
    <View className="flex-row rounded-2xl p-1" style={{ backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: theme.glassBorder }}>
      {options.map((o) => {
        const active = o.id === value;
        return (
          <Pressable
            key={o.id}
            onPress={() => {
              h.select();
              onChange(o.id);
            }}
            className="flex-1 items-center rounded-xl py-2.5"
            style={{ backgroundColor: active ? theme.accent : 'transparent' }}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Txt className="text-sm font-semibold" style={{ color: active ? '#1A1206' : theme.text }}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
