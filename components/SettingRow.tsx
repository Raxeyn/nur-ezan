import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Txt } from './Txt';

interface Props {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  value?: boolean;
  onValueChange?: (v: boolean) => void;
  onPress?: () => void;
  right?: ReactNode;
}

export function SettingRow({ icon, title, subtitle, value, onValueChange, onPress, right }: Props) {
  const theme = useTheme();
  const content = (
    <View className="flex-row items-center py-3">
      <View className="mr-3 h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: theme.accent + '22' }}>
        <Ionicons name={icon} size={18} color={theme.accent} />
      </View>
      <View className="flex-1 pr-2">
        <Txt className="text-base font-medium">{title}</Txt>
        {subtitle ? <Txt variant="small" className="mt-0.5">{subtitle}</Txt> : null}
      </View>
      {onValueChange ? (
        <Switch value={value} onValueChange={onValueChange} trackColor={{ true: theme.accent, false: 'rgba(255,255,255,0.15)' }} thumbColor="#fff" />
      ) : (
        right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={theme.textMuted} /> : null)
      )}
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{content}</Pressable> : content;
}
