import { CUSTOM_THEMES, PALETTES, applyAccent, type FontScaleId } from '@/constants/theme';
import type { Settings, WidgetLook } from './settings';

/** Widget yazı boyutu çarpanları (uygulama ölçeğinden bağımsız; widget alanı küçük olduğu için daha geniş aralık) */
export const WIDGET_TEXT_SCALES: Record<FontScaleId, number> = { kucuk: 0.9, normal: 1, buyuk: 1.1, cokbuyuk: 1.2 };

/** Widget zeminleri. "tema" uygulamanın temasını, "cam" duvar kâğıdını izler; ötekiler sabittir (üst, alt, vurgu). */
export const WIDGET_LOOKS: { id: WidgetLook; label: string; colors?: [string, string]; accent?: string }[] = [
  { id: 'tema', label: 'Temam' },
  { id: 'cam', label: 'Cam', colors: ['#2A2D38', '#101218'], accent: '#FFFFFF' },
  { id: 'gece', label: 'Gece', colors: ['#1B2550', '#080C1E'], accent: '#F5C26B' },
  { id: 'siyah', label: 'Siyah', colors: ['#17171B', '#000000'], accent: '#F5C26B' },
  { id: 'zumrut', label: 'Zümrüt', colors: ['#0A4A3B', '#03211A'], accent: '#F2C75C' },
  { id: 'turkuaz', label: 'Turkuaz', colors: ['#0E4A5B', '#062029'], accent: '#7FD6E8' },
  { id: 'kehribar', label: 'Kehribar', colors: ['#50301A', '#1F1108'], accent: '#FBBF24' },
  { id: 'gul', label: 'Gül', colors: ['#54283A', '#1F0F17'], accent: '#F6B6C4' },
  { id: 'mor', label: 'Mor', colors: ['#352466', '#130C2C'], accent: '#C9B6FF' },
  { id: 'krem', label: 'Krem', colors: ['#FFFBF1', '#EBDFC5'], accent: '#8A5A12' },
  { id: 'inci', label: 'İnci', colors: ['#FFFFFF', '#E4E8EE'], accent: '#14528A' },
];

/** Widget'a (Java) "nur.widget" verisiyle iletilen, çözümlenmiş görünüm. Renkler #RRGGBB / #AARRGGBB. */
export interface WidgetStylePayload {
  /** Zemin geçişi: üst ve alt */
  bg: string;
  bg2: string;
  /** 0–255 */
  bgAlpha: number;
  text: string;
  textMuted: string;
  accent: string;
  scale: number;
  countdown: boolean;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** WCAG göreli parlaklık (0–1) */
export function luminance(hex: string): number {
  const lin = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

const toHex2 = (n: number) => Math.round(n).toString(16).padStart(2, '0').toUpperCase();

/** "#RRGGBB" + saydamlık (0–1) → "rgba(r,g,b,a)" (uygulama içi önizleme için) */
export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${Math.round(alpha * 1000) / 1000})`;
}

/** Widget ayarlarını ve uygulamanın temasını, widget'ın doğrudan kullanacağı değerlere çevirir. */
export function resolveWidgetStyle(settings: Pick<Settings, 'widget' | 'appTheme' | 'accent'>): WidgetStylePayload {
  const w = settings.widget;
  const look = WIDGET_LOOKS.find((l) => l.id === w.look) ?? WIDGET_LOOKS[0];
  // Vakte göre değişen temada widget, gece tonunda sabit kalır
  const theme = applyAccent(settings.appTheme === 'vakit' ? PALETTES.yatsi : (CUSTOM_THEMES[settings.appTheme] ?? CUSTOM_THEMES.cami), settings.accent);
  const [bg, bg2] = look.colors ?? (theme.mode === 'light' ? [theme.gradient[0], theme.gradient[2]] : [theme.gradient[1], theme.gradient[0]]);
  const opacity = Math.min(100, Math.max(0, w.opacity));
  const darkText = luminance(bg) > 0.5 && opacity >= 40;
  const text = darkText ? '#1F1B14' : '#F7F1E3';
  const accent = look.accent ?? theme.accent;
  return {
    bg,
    bg2,
    bgAlpha: Math.round((opacity / 100) * 255),
    text,
    textMuted: `#B3${text.slice(1)}`,
    // Açık zeminde parlak vurgu okunmaz: koyu tona çek
    accent: darkText && luminance(accent) > 0.35 ? `#${hexToRgb(accent).map((v) => toHex2(v * 0.55)).join('')}` : accent,
    scale: WIDGET_TEXT_SCALES[w.textScale] ?? 1,
    countdown: w.showCountdown,
  };
}
