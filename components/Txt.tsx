import { StyleSheet, Text, type TextProps } from 'react-native';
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

/** Tailwind yazı boyutları: [fontSize, lineHeight] */
const SIZES: Record<string, [number, number]> = {
  xs: [12, 16],
  sm: [14, 20],
  base: [16, 24],
  lg: [18, 28],
  xl: [20, 28],
  '2xl': [24, 32],
  '3xl': [30, 36],
  '4xl': [36, 40],
};

/** className içindeki text-* / leading-[Npx] sınıflarından boyutu çıkarır (Tailwind'de en büyük sınıf kazanır). */
function sizeFromClasses(cls: string): { size?: number; line?: number } {
  let best: [number, number] | undefined;
  for (const m of cls.matchAll(/(?:^|\s)text-(xs|sm|base|lg|xl|2xl|3xl|4xl)(?=\s|$)/g)) {
    const s = SIZES[m[1]];
    if (!best || s[0] > best[0]) best = s;
  }
  const lead = cls.match(/(?:^|\s)leading-\[(\d+)px\](?=\s|$)/);
  return { size: best?.[0], line: lead ? Number(lead[1]) : best?.[1] };
}

export function Txt({ variant = 'body', className = '', style, ...rest }: TextProps & { variant?: Variant; className?: string }) {
  const theme = useTheme();
  const color = variant === 'muted' || variant === 'small' ? theme.textMuted : variant === 'accent' ? theme.accent : theme.text;
  const classes = `${CLASSES[variant]} ${className}`;

  // Yazı boyutu ölçeği: normal (1×) iken hiçbir şeyi değiştirmeyiz
  let scaled: { fontSize: number; lineHeight?: number } | undefined;
  if (theme.fontScale !== 1) {
    const flat = StyleSheet.flatten(style) ?? {};
    const fromClass = sizeFromClasses(classes);
    const size = typeof flat.fontSize === 'number' ? flat.fontSize : fromClass.size;
    const line = typeof flat.lineHeight === 'number' ? flat.lineHeight : fromClass.line;
    if (size) scaled = { fontSize: Math.round(size * theme.fontScale * 10) / 10, lineHeight: line ? Math.round(line * theme.fontScale) : undefined };
  }

  return <Text {...rest} className={classes} style={[{ color }, style, scaled]} />;
}
