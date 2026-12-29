/** Tailwind yazı boyutları: [fontSize, lineHeight] */
const SIZES: Record<string, [number, number]> = {
  xs: [12, 17],
  sm: [14, 20],
  base: [16, 24],
  lg: [18, 26],
  xl: [20, 28],
  '2xl': [24, 32],
  '3xl': [30, 37],
  '4xl': [36, 43],
  '5xl': [48, 56],
};

export type TextVariant = 'title' | 'h2' | 'body' | 'muted' | 'accent' | 'small' | 'arabic';

const VARIANT_SIZE: Record<TextVariant, string> = { title: '3xl', h2: 'lg', body: 'base', muted: 'sm', accent: 'sm', small: 'xs', arabic: '2xl' };

/** Arapça harekeler satır arasında kesilmesin */
export const ARABIC_LINE = 2.05;
/**
 * Son satırın altındaki esre ve tenvinler için boş satır yüksekliği (yazı boyutunun katı). Android yazıyı son satırın
 * bittiği yerde keser; paddingBottom bunu önlemez, bu yüzden pay metnin içine satır olarak eklenir.
 */
export const ARABIC_TAIL = 0.4;
export const ARABIC_FONT = 'AmiriQuran';

/**
 * Yazı boyutunu hesaplar: style > className'deki text-* > varyant. Tailwind'de "text-base", "text-4xl"i ezdiği için
 * (sınıf sırası alfabetik) boyut sınıflara bırakılmaz, buradan satır içi verilir.
 */
export function textSize(variant: TextVariant, className: string, style: { fontSize?: unknown; lineHeight?: unknown } | undefined, scale: number): { fontSize: number; lineHeight: number } {
  const cls = [...className.matchAll(/(?:^|\s)text-(xs|sm|base|lg|[2-5]?xl)(?=\s|$)/g)].pop()?.[1];
  const [size, line] = SIZES[cls ?? VARIANT_SIZE[variant]];
  const fontSize = typeof style?.fontSize === 'number' ? style.fontSize : size;
  const natural = variant === 'arabic' ? fontSize * ARABIC_LINE : typeof style?.fontSize === 'number' ? fontSize * 1.35 : line;
  const lineHeight = typeof style?.lineHeight === 'number' ? style.lineHeight : natural;
  return { fontSize: Math.round(fontSize * scale * 10) / 10, lineHeight: Math.round(lineHeight * scale) };
}
