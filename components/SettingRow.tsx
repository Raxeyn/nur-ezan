import { Icon, type IconName } from './Icon';
import type { ReactNode } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Glass } from './Glass';
import { Txt } from './Txt';

interface Props {
  icon: IconName;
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
      <View className="mr-3 h-10 w-10 items-center justify-center" style={{ borderRadius: 14, overflow: 'hidden' }}>
        <Glass radius={14} tone={theme.accent} strength={0.2} />
        <Icon name={icon} size={20} color={theme.accent} />
      </View>
      <View className="flex-1 pr-2">
        <Txt className="text-base font-medium">{title}</Txt>
        {subtitle ? <Txt variant="small" className="mt-0.5">{subtitle}</Txt> : null}
      </View>
      {onValueChange ? (
        <Switch value={value} onValueChange={onValueChange} accessibilityLabel={title} trackColor={{ true: theme.accent, false: theme.fillStrong }} thumbColor="#fff" />
      ) : (
        right ?? (onPress ? <Icon name="chevron-forward" size={18} color={theme.textMuted} /> : null)
      )}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} className="active:opacity-70" accessibilityRole="button">
      {content}
    </Pressable>
  ) : (
    content
  );
}
