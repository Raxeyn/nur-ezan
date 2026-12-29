import { createContext, useContext } from 'react';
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

/** Arapça metnin içindeki Arapça parça mı? (pay satırı yalnızca en dışa eklenir) */
const InArabic = createContext(false);

/** Uygulamanın yazı bileşeni: varyant, tema rengi ve kullanıcının yazı boyutu ölçeği. */
export function Txt({ variant = 'body', className = '', style, children, ...rest }: TextProps & { variant?: TextVariant; className?: string }) {
  const theme = useTheme();
  const color = variant === 'muted' || variant === 'small' ? theme.textMuted : variant === 'accent' ? theme.accent : theme.text;
  const size = textSize(variant, className, StyleSheet.flatten(style) ?? undefined, theme.fontScale);
  const family = variant === 'arabic' ? { fontFamily: ARABIC_FONT, writingDirection: 'rtl' as const } : undefined;
  const nested = useContext(InArabic);
  // Satır yüksekliği elle verilen tek satırlık harf kutularında pay zaten vardır
  const tail = variant === 'arabic' && !nested && !rest.numberOfLines && StyleSheet.flatten(style)?.lineHeight === undefined;
  const text = (
    <Text {...rest} className={`${CLASSES[variant]} ${className}`} style={[{ color }, family, style, size]}>
      {children}
      {tail ? '\n' : null}
      {tail ? <Text style={{ fontSize: 4, lineHeight: Math.round(size.fontSize * ARABIC_TAIL) }}>{'\u00A0'}</Text> : null}
    </Text>
  );
  return variant === 'arabic' ? <InArabic.Provider value>{text}</InArabic.Provider> : text;
}
