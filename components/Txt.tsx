import { Text, type TextProps } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

type Variant = 'title' | 'h2' | 'body' | 'muted' | 'accent' | 'small' | 'arabic';

const CLASSES: Record<Variant, string> = {
  title: 'text-3xl font-bold tracking-tight',
  h2: 'text-lg font-semibold',
  body: 'text-base',
  muted: 'text-sm',
  accent: 'text-sm font-semibold',
  small: 'text-xs',
  arabic: 'text-2xl leading-[44px] text-right',
};

export function Txt({ variant = 'body', className = '', style, ...rest }: TextProps & { variant?: Variant; className?: string }) {
  const theme = useTheme();
  const color = variant === 'muted' || variant === 'small' ? theme.textMuted : variant === 'accent' ? theme.accent : theme.text;
  return <Text {...rest} className={`${CLASSES[variant]} ${className}`} style={[{ color }, style]} />;
}
