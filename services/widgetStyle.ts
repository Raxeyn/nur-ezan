import type { FontScaleId } from '@/constants/theme';
import type { WidgetDesign, WidgetLayout, WidgetSettings, WidgetShow } from './settings';

/** Widget yazı boyutu çarpanları (uygulama ölçeğinden bağımsız; widget alanı küçük olduğu için daha geniş aralık) */
export const WIDGET_TEXT_SCALES: Record<FontScaleId, number> = { kucuk: 0.85, normal: 1, buyuk: 1.15, cokbuyuk: 1.3 };

/** Arka plan renk önayarları (#RRGGBB) */
export const WIDGET_BG_PRESETS: { id: string; label: string; color: string }[] = [
  { id: 'gece', label: 'Gece', color: '#0B1026' },
  { id: 'siyah', label: 'Siyah', color: '#000000' },
  { id: 'zumrut', label: 'Zümrüt', color: '#05382D' },
  { id: 'camgobegi', label: 'Turkuaz', color: '#0A3A47' },
  { id: 'kehribar', label: 'Kehribar', color: '#3B2212' },
  { id: 'bordo', label: 'Bordo', color: '#3A0F1E' },
  { id: 'mor', label: 'Mor', color: '#241338' },
  { id: 'krem', label: 'Krem', color: '#F7F1E3' },
];

/** Widget'a (Java) "nur.widget" verisiyle iletilen, çözümlenmiş görünüm. Renkler #RRGGBB / #AARRGGBB. */
export interface WidgetStylePayload {
  bg: string;
  /** 0–255 */
  bgAlpha: number;
  text: string;
  textMuted: string;
  accent: string;
  scale: number;
  countdown: boolean;
  layout: WidgetLayout;
  show: WidgetShow;
  design: WidgetDesign;
  /** Cami siluetinin rengi (#RRGGBB) */
  art: string;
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

/** Cami siluetinin rengi: zeminin tonunda, koyu zeminde açık / açık zeminde koyu. */
export function artColor(bg: string, lightBg: boolean): string {
  const rgb = hexToRgb(bg);
  const max = Math.max(...rgb);
  const out = lightBg ? rgb.map((v) => v * 0.5) : max < 12 ? [150, 156, 168] : rgb.map((v) => (v / max) * 185 * 0.6 + 200 * 0.4);
  return `#${out.map(toHex2).join('')}`;
}

/**
 * Widget ayarlarını (ve uygulamanın vurgu rengini) widget'ın doğrudan kullanacağı değerlere çevirir.
 * Açık renkli ve yeterince opak arka planda yazı rengi otomatik koyulaşır.
 */
export function resolveWidgetStyle(w: WidgetSettings, accent: string): WidgetStylePayload {
  const opacity = Math.min(100, Math.max(0, w.bgOpacity));
  const darkText = luminance(w.bgColor) > 0.5 && opacity >= 40;
  const text = darkText ? '#1F1B14' : '#F7F1E3';
  const muted = `#B3${text.slice(1)}`; // %70
  return {
    bg: w.bgColor,
    bgAlpha: Math.round((opacity / 100) * 255),
    text,
    textMuted: muted,
    // Açık zeminde parlak altın okunmaz: koyu tona çek
    accent: darkText && luminance(accent) > 0.35 ? `#${[...hexToRgb(accent)].map((v) => toHex2(v * 0.55)).join('')}` : accent,
    scale: WIDGET_TEXT_SCALES[w.textScale] ?? 1,
    countdown: w.showCountdown,
    layout: w.layout,
    show: w.show,
    design: w.design,
    art: artColor(w.bgColor, darkText),
  };
}
