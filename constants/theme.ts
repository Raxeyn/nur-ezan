export type ThemePeriod = 'imsak' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi';
export type ThemeMode = 'dark' | 'light';
/** vakit = vakte göre otomatik; koyu / acik / amoled = sabit; gece…kehribar = eski "klasik" renkli temalar */
export type AppThemeId = 'vakit' | 'koyu' | 'acik' | 'amoled' | 'gece' | 'yesil' | 'ravza' | 'kehribar';
export type AccentId = 'otomatik' | 'altin' | 'camgobegi' | 'zumrut' | 'kehribar' | 'gul' | 'mor' | 'mercan';
export type FontScaleId = 'kucuk' | 'normal' | 'buyuk' | 'cokbuyuk';

export interface Palette {
  period: ThemePeriod;
  mode: ThemeMode;
  label: string;
  gradient: [string, string, string];
  /** Düz arka plan (gradyan yüklenmeden önce / ekran geçişlerinde) */
  bg: string;
  accent: string;
  accentSoft: string;
  /** Vurgu renginin üstündeki yazı/ikon rengi */
  onAccent: string;
  text: string;
  textMuted: string;
  glass: string;
  glassBorder: string;
  /** Hafif dolgu (çip, ayrık satır, pasif düğme) */
  fill: string;
  /** Daha belirgin dolgu / pasif anahtar rayı */
  fillStrong: string;
  /** İnce ayırıcı çizgi */
  line: string;
  /** Alt sekme çubuğu */
  surface: string;
}

export interface Theme extends Palette {
  /** Yazı boyutu çarpanı (Txt uygular) */
  fontScale: number;
}

const DARK = {
  mode: 'dark' as ThemeMode,
  onAccent: '#1A1206',
  text: '#F7F1E3',
  textMuted: 'rgba(247,241,227,0.65)',
  glass: 'rgba(255,255,255,0.07)',
  glassBorder: 'rgba(255,255,255,0.14)',
  fill: 'rgba(255,255,255,0.07)',
  fillStrong: 'rgba(255,255,255,0.16)',
  line: 'rgba(255,255,255,0.06)',
  surface: 'rgba(16,19,34,0.92)',
};

const LIGHT = {
  mode: 'light' as ThemeMode,
  onAccent: '#FFFFFF',
  text: '#1F1B14',
  textMuted: 'rgba(31,27,20,0.62)',
  glass: 'rgba(255,255,255,0.72)',
  glassBorder: 'rgba(31,27,20,0.12)',
  fill: 'rgba(31,27,20,0.06)',
  fillStrong: 'rgba(31,27,20,0.16)',
  line: 'rgba(31,27,20,0.08)',
  surface: 'rgba(255,252,244,0.97)',
};

type Tone = Omit<Palette, 'bg'>;
const make = (p: Tone): Palette => ({ ...p, bg: p.gradient[0] });

/** Vakte göre otomatik tema: Seher / Gündüz / İkindi / Akşam / Gece tonları */
export const PALETTES: Record<ThemePeriod, Palette> = {
  imsak: make({ ...DARK, period: 'imsak', label: 'Seher', gradient: ['#0B1026', '#1E2A5A', '#3B3170'], accent: '#F5C26B', accentSoft: '#FFE1A6' }),
  ogle: make({ ...DARK, period: 'ogle', label: 'Gündüz', gradient: ['#06202B', '#0E3B4A', '#1B5866'], accent: '#FFD27A', accentSoft: '#FFEBC0' }),
  ikindi: make({ ...DARK, period: 'ikindi', label: 'İkindi', gradient: ['#1A1208', '#3D2A12', '#6B4518'], accent: '#FFB547', accentSoft: '#FFD9A0' }),
  aksam: make({ ...DARK, period: 'aksam', label: 'Akşam', gradient: ['#1B0B14', '#4A1C2A', '#8A3B2E'], accent: '#FFA24C', accentSoft: '#FFD0A3' }),
  yatsi: make({ ...DARK, period: 'yatsi', label: 'Gece', gradient: ['#05060F', '#0D1230', '#1A1F4A'], accent: '#E8B86B', accentSoft: '#F7DDB0' }),
};

export const CUSTOM_THEMES: Record<Exclude<AppThemeId, 'vakit'>, Palette> = {
  koyu: make({ ...DARK, period: 'yatsi', label: 'Koyu', gradient: ['#0D1017', '#141A26', '#1B2433'], accent: '#F5C26B', accentSoft: '#FFE1A6' }),
  acik: make({
    ...LIGHT,
    period: 'ogle',
    label: 'Açık',
    gradient: ['#FBF7EC', '#F3ECD9', '#EADFC4'],
    accent: '#A8741A',
    accentSoft: '#C99432',
  }),
  amoled: make({
    ...DARK,
    period: 'yatsi',
    label: 'AMOLED Siyah',
    gradient: ['#000000', '#000000', '#000000'],
    glass: 'rgba(255,255,255,0.06)',
    glassBorder: 'rgba(255,255,255,0.12)',
    surface: 'rgba(8,8,8,0.97)',
    accent: '#F5C26B',
    accentSoft: '#FFE1A6',
  }),
  gece: make({ ...DARK, period: 'yatsi', label: 'Kâbe Gecesi', gradient: ['#060813', '#0F1633', '#1D254F'], accent: '#F5C26B', accentSoft: '#FFE6B3' }),
  yesil: make({ ...DARK, period: 'ogle', label: 'Medine Yeşili', gradient: ['#041E17', '#0B3B2E', '#145844'], accent: '#F3C96B', accentSoft: '#FCE3A6' }),
  ravza: make({ ...DARK, period: 'imsak', label: 'Ravza Turkuazı', gradient: ['#061A24', '#0E3647', '#175469'], accent: '#6EE7B7', accentSoft: '#A7F3D0' }),
  kehribar: make({ ...DARK, period: 'aksam', label: 'Sıcak Kehribar', gradient: ['#1A0F08', '#3B2212', '#5C3419'], accent: '#FBBF24', accentSoft: '#FDE68A' }),
};

export const THEME_OPTIONS: { id: AppThemeId; label: string; color: string }[] = [
  { id: 'vakit', label: 'Vakte Göre (Otomatik)', color: '#F5C26B' },
  { id: 'koyu', label: 'Koyu', color: '#141A26' },
  { id: 'acik', label: 'Açık', color: '#F3ECD9' },
  { id: 'amoled', label: 'AMOLED Siyah', color: '#000000' },
  { id: 'gece', label: 'Kâbe Gecesi', color: '#1D254F' },
  { id: 'yesil', label: 'Medine Yeşili', color: '#145844' },
  { id: 'ravza', label: 'Ravza Turkuazı', color: '#175469' },
  { id: 'kehribar', label: 'Sıcak Kehribar', color: '#8A4F22' },
];

/** Vurgu rengi seçenekleri: koyu temalarda parlak, açık temada kontrastı korumak için koyu ton kullanılır. */
export const ACCENTS: Record<Exclude<AccentId, 'otomatik'>, { label: string; dark: { accent: string; soft: string }; light: { accent: string; soft: string } }> = {
  altin: { label: 'Altın', dark: { accent: '#F5C26B', soft: '#FFE1A6' }, light: { accent: '#A8741A', soft: '#C99432' } },
  camgobegi: { label: 'Camgöbeği', dark: { accent: '#2DD4BF', soft: '#99F6E4' }, light: { accent: '#0F766E', soft: '#14B8A6' } },
  zumrut: { label: 'Zümrüt', dark: { accent: '#34D399', soft: '#A7F3D0' }, light: { accent: '#047857', soft: '#10B981' } },
  kehribar: { label: 'Kehribar', dark: { accent: '#FBBF24', soft: '#FDE68A' }, light: { accent: '#B45309', soft: '#D97706' } },
  gul: { label: 'Gül', dark: { accent: '#F9A8D4', soft: '#FBCFE8' }, light: { accent: '#BE185D', soft: '#DB2777' } },
  mor: { label: 'Mor', dark: { accent: '#C4B5FD', soft: '#DDD6FE' }, light: { accent: '#6D28D9', soft: '#8B5CF6' } },
  mercan: { label: 'Mercan', dark: { accent: '#FB7185', soft: '#FDA4AF' }, light: { accent: '#BE123C', soft: '#E11D48' } },
};

export const ACCENT_OPTIONS: { id: AccentId; label: string; color: string }[] = [
  { id: 'otomatik', label: 'Otomatik', color: '#F5C26B' },
  ...(Object.keys(ACCENTS) as Exclude<AccentId, 'otomatik'>[]).map((id) => ({ id, label: ACCENTS[id].label, color: ACCENTS[id].dark.accent })),
];

export const FONT_SCALES: { id: FontScaleId; label: string; scale: number }[] = [
  { id: 'kucuk', label: 'Küçük', scale: 0.9 },
  { id: 'normal', label: 'Normal', scale: 1 },
  { id: 'buyuk', label: 'Büyük', scale: 1.12 },
  { id: 'cokbuyuk', label: 'Çok Büyük', scale: 1.25 },
];

export function fontScaleValue(id: FontScaleId | undefined): number {
  return FONT_SCALES.find((f) => f.id === id)?.scale ?? 1;
}

/** Seçilen vurgu rengini paletin üstüne uygular ('otomatik' ise palet olduğu gibi kalır). */
export function applyAccent(palette: Palette, accent: AccentId | undefined): Palette {
  if (!accent || accent === 'otomatik' || !ACCENTS[accent]) return palette;
  const tone = ACCENTS[accent][palette.mode];
  return { ...palette, accent: tone.accent, accentSoft: tone.soft };
}
