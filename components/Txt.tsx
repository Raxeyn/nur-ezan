import { StyleSheet, Text, type TextProps } from 'react-native';
import { ARABIC_FONT, ARABIC_TAIL, textSize, type TextVariant } from '@/constants/typography';
import { useTheme } from '@/hooks/useTheme';

const CLASSES: Record<TextVariant, string> = {
  title: 'font-bold tracking-tight',
  h2: 'font-semibold',
  body: '',
  muted: '',
  accent: 'font-semibold',
  small: '',
  arabic: 'text-right',
};

/** Uygulamanın yazı bileşeni: varyant, tema rengi ve kullanıcının yazı boyutu ölçeği. */
export function Txt({ variant = 'body', className = '', style, ...rest }: TextProps & { variant?: TextVariant; className?: string }) {
  const theme = useTheme();
  const color = variant === 'muted' || variant === 'small' ? theme.textMuted : variant === 'accent' ? theme.accent : theme.text;
  const size = textSize(variant, className, StyleSheet.flatten(style) ?? undefined, theme.fontScale);
  const family = variant === 'arabic' ? { fontFamily: ARABIC_FONT, writingDirection: 'rtl' as const, paddingBottom: Math.round(size.fontSize * ARABIC_TAIL) } : undefined;
  return <Text {...rest} className={`${CLASSES[variant]} ${className}`} style={[{ color }, family, style, size]} />;
}
