export type ThemePeriod = 'imsak' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi';
export type ThemeMode = 'dark' | 'light';
export type DarkThemeId = 'cami' | 'tuva' | 'nur' | 'koyu' | 'amoled' | 'gece' | 'yesil' | 'ravza' | 'kehribar' | 'zumrut' | 'cini' | 'lacivert' | 'bogaz' | 'safak' | 'gunbatimi' | 'bordo' | 'gulkurusu' | 'erguvan' | 'sumbul' | 'kandil' | 'orman' | 'zeytin' | 'kahve' | 'bakir' | 'antrasit' | 'buz';
export type LightThemeId = 'acik' | 'sedef' | 'kum' | 'nane' | 'gokyuzu' | 'lavanta' | 'gulyapragi' | 'limon';
/** vakit = vakte göre otomatik; diğerleri sabit */
export type AppThemeId = 'vakit' | DarkThemeId | LightThemeId;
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
  /** Olumlu durum (kıble hizalandı vb.) */
  success: string;
  /** Hata / uyarı metni */
  danger: string;
}

export interface Theme extends Palette {
  iconStyle: 'cizgi' | 'ikiton' | 'dolu';
  /** Cam parlaması ve ışık çizgisi */
  glossy: boolean;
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
  success: '#4ADE80',
  danger: '#FCA5A5',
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
  success: '#15803D',
  danger: '#B91C1C',
};

type Tone = Omit<Palette, 'bg'>;
/** Koyu temalarda alt sekme çubuğu temanın kendi en koyu tonunu alır. */
const make = (p: Tone): Palette => ({ ...p, bg: p.gradient[0], surface: p.surface === DARK.surface ? `${p.gradient[0]}F2` : p.surface });

/** Vakte göre otomatik tema: Seher / Gündüz / İkindi / Akşam / Gece tonları */
export const PALETTES: Record<ThemePeriod, Palette> = {
  imsak: make({ ...DARK, period: 'imsak', label: 'Seher', gradient: ['#0B1026', '#1E2A5A', '#3B3170'], accent: '#F5C26B', accentSoft: '#FFE1A6' }),
  ogle: make({ ...DARK, period: 'ogle', label: 'Gündüz', gradient: ['#06202B', '#0E3B4A', '#1B5866'], accent: '#FFD27A', accentSoft: '#FFEBC0' }),
  ikindi: make({ ...DARK, period: 'ikindi', label: 'İkindi', gradient: ['#1A1208', '#3D2A12', '#6B4518'], accent: '#FFB547', accentSoft: '#FFD9A0' }),
  aksam: make({ ...DARK, period: 'aksam', label: 'Akşam', gradient: ['#1B0B14', '#4A1C2A', '#8A3B2E'], accent: '#FFA24C', accentSoft: '#FFD0A3' }),
  yatsi: make({ ...DARK, period: 'yatsi', label: 'Gece', gradient: ['#05060F', '#0D1230', '#1A1F4A'], accent: '#E8B86B', accentSoft: '#F7DDB0' }),
};

export const CUSTOM_THEMES: Record<Exclude<AppThemeId, 'vakit'>, Palette> = {
  /** Uygulama simgesinin renkleri: koyu yeşil gece ve altın */
  cami: make({ ...DARK, period: 'yatsi', label: 'Yeşil Altın', gradient: ['#020B09', '#041A15', '#07291F'], accent: '#E9C88A', accentSoft: '#F6E3BC', onAccent: '#1A1406', text: '#FBF6EA' }),
  /** Tuvâ vadisindeki ateşin renkleri: gece ve alev */
  tuva: make({ ...DARK, period: 'yatsi', label: 'Tuvâ Ateşi', gradient: ['#0A0A1A', '#17133A', '#2E1B40'], accent: '#FFB547', accentSoft: '#FFDDA0', text: '#FFF6E2' }),
  /** Siyah-lila tema: siyah zemin, lila vurgu */
  nur: make({
    ...DARK,
    period: 'yatsi',
    label: 'Siyah-Lila',
    gradient: ['#08080C', '#0A090F', '#0D0B14'],
    onAccent: '#140D26',
    text: '#FFFFFF',
    textMuted: '#A3A1AE',
    glass: '#17151F',
    glassBorder: 'rgba(191,168,255,0.12)',
    fill: 'rgba(255,255,255,0.05)',
    surface: 'rgba(15,13,22,0.96)',
    accent: '#BFA8FF',
    accentSoft: '#C4B5FD',
  }),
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
  zumrut: make({ ...DARK, period: 'ogle', label: 'Zümrüt', gradient: ['#02201A', '#06382D', '#07372C'], accent: '#F2C75C', accentSoft: '#FBE3A0' }),
  cini: make({ ...DARK, period: 'ogle', label: 'Çini Mavisi', gradient: ['#04182E', '#0A3157', '#0B3252'], accent: '#7FD6E8', accentSoft: '#C2EEF6' }),
  lacivert: make({ ...DARK, period: 'yatsi', label: 'Lacivert Altın', gradient: ['#050B1E', '#0B1A3C', '#132A5C'], accent: '#E9BE62', accentSoft: '#F8E1AC' }),
  bogaz: make({ ...DARK, period: 'yatsi', label: 'Boğaz Mehtabı', gradient: ['#041420', '#0A2A3F', '#0E3347'], accent: '#F0D9A0', accentSoft: '#FAEDCD' }),
  safak: make({ ...DARK, period: 'imsak', label: 'Şafak', gradient: ['#141033', '#3A2358', '#46253C'], accent: '#FFC08A', accentSoft: '#FFDFC2' }),
  gunbatimi: make({ ...DARK, period: 'aksam', label: 'Gün Batımı', gradient: ['#200A18', '#541B2C', '#4E2519'], accent: '#FFC163', accentSoft: '#FFE0AF' }),
  bordo: make({ ...DARK, period: 'aksam', label: 'Kadife Bordo', gradient: ['#1C060C', '#3D0F1B', '#5B1929'], accent: '#F0C274', accentSoft: '#FAE2B6' }),
  gulkurusu: make({ ...DARK, period: 'aksam', label: 'Gül Kurusu', gradient: ['#1F0F17', '#43202F', '#492432'], accent: '#F6B6C4', accentSoft: '#FBDAE1' }),
  erguvan: make({ ...DARK, period: 'imsak', label: 'Erguvan', gradient: ['#1B0820', '#3C1546', '#4B1D54'], accent: '#F0A6DA', accentSoft: '#F9D3EE' }),
  sumbul: make({ ...DARK, period: 'imsak', label: 'Mor Sümbül', gradient: ['#110B2A', '#271C55', '#322664'], accent: '#C9B6FF', accentSoft: '#E4DAFF' }),
  kandil: make({ ...DARK, period: 'yatsi', label: 'Kandil Gecesi', gradient: ['#0C0719', '#1F1338', '#3A2150'], accent: '#FFCB6B', accentSoft: '#FFE5B5' }),
  orman: make({ ...DARK, period: 'ogle', label: 'Çam Ormanı', gradient: ['#07160D', '#122C1B', '#193622'], accent: '#B9DD8B', accentSoft: '#DBEFC2' }),
  zeytin: make({ ...DARK, period: 'ikindi', label: 'Zeytin Dalı', gradient: ['#14160A', '#2A2E14', '#2D3216'], accent: '#E3D27A', accentSoft: '#F2E8B4' }),
  kahve: make({ ...DARK, period: 'ikindi', label: 'Türk Kahvesi', gradient: ['#150D09', '#2D1C14', '#402C20'], accent: '#E6B98A', accentSoft: '#F4DCC2' }),
  bakir: make({ ...DARK, period: 'ikindi', label: 'Bakır', gradient: ['#1A0D08', '#3A1D11', '#442416'], accent: '#F5A878', accentSoft: '#FBD3BA' }),
  antrasit: make({ ...DARK, period: 'yatsi', label: 'Antrasit', gradient: ['#101113', '#1C1E22', '#2A2D33'], accent: '#D9C08A', accentSoft: '#EDE0C2' }),
  buz: make({ ...DARK, period: 'yatsi', label: 'Kutup Gecesi', gradient: ['#07131A', '#112733', '#183340'], accent: '#A5E3F5', accentSoft: '#D3F2FA' }),
  sedef: make({ ...LIGHT, period: 'ogle', label: 'Sedef', gradient: ['#FBFAF7', '#F2F0EA', '#E6E2D8'], accent: '#7A5A12', accentSoft: '#9A7526' }),
  kum: make({ ...LIGHT, period: 'ikindi', label: 'Çöl Kumu', gradient: ['#FAF1E2', '#F2E2C8', '#E6CFA8'], accent: '#8A4A12', accentSoft: '#A8622A' }),
  nane: make({ ...LIGHT, period: 'ogle', label: 'Taze Nane', gradient: ['#F1FAF5', '#DDF1E6', '#C4E4D3'], accent: '#0C6447', accentSoft: '#1C8060' }),
  gokyuzu: make({ ...LIGHT, period: 'ogle', label: 'Açık Gökyüzü', gradient: ['#F2F8FD', '#DDECF8', '#C3DCF0'], accent: '#14528A', accentSoft: '#2A6DAA' }),
  lavanta: make({ ...LIGHT, period: 'imsak', label: 'Lavanta', gradient: ['#F8F5FD', '#EAE3F7', '#D8CDEE'], accent: '#5B3A9E', accentSoft: '#7552BA' }),
  gulyapragi: make({ ...LIGHT, period: 'aksam', label: 'Gül Yaprağı', gradient: ['#FDF5F5', '#F8E3E5', '#F0CDD2'], accent: '#9A2747', accentSoft: '#B84664' }),
  limon: make({ ...LIGHT, period: 'ogle', label: 'Limon Çiçeği', gradient: ['#FCFBEE', '#F4F2D2', '#E8E4B0'], accent: '#5F5A0A', accentSoft: '#7D771E' }),
};

const CUSTOM_IDS = Object.keys(CUSTOM_THEMES) as Exclude<AppThemeId, 'vakit'>[];
export const DARK_THEME_IDS = CUSTOM_IDS.filter((id) => CUSTOM_THEMES[id].mode === 'dark');
export const LIGHT_THEME_IDS = CUSTOM_IDS.filter((id) => CUSTOM_THEMES[id].mode === 'light');

export const THEME_OPTIONS: { id: AppThemeId; label: string; color: string }[] = [
  { id: 'vakit', label: 'Vakte Göre (Otomatik)', color: '#F5C26B' },
  ...CUSTOM_IDS.map((id) => ({ id, label: CUSTOM_THEMES[id].label, color: CUSTOM_THEMES[id].gradient[1] })),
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

/** Koyu zeminli yüzeylerde (bildirim kartı) kullanılacak vurgu: seçilen vurgu > koyu temanın vurgusu > marka lilası. */
export const BRAND_ACCENT = '#BFA8FF';
export function notificationAccent(accent: AccentId | undefined, appTheme: AppThemeId | undefined): string {
  if (accent && accent !== 'otomatik' && ACCENTS[accent]) return ACCENTS[accent].dark.accent;
  const t = appTheme && appTheme !== 'vakit' ? CUSTOM_THEMES[appTheme] : undefined;
  return t && t.mode === 'dark' ? t.accent : BRAND_ACCENT;
}

/** Seçilen vurgu rengini paletin üstüne uygular ('otomatik' ise palet olduğu gibi kalır). */
export function applyAccent(palette: Palette, accent: AccentId | undefined): Palette {
  if (!accent || accent === 'otomatik' || !ACCENTS[accent]) return palette;
  const tone = ACCENTS[accent][palette.mode];
  return { ...palette, accent: tone.accent, accentSoft: tone.soft };
}

/** Yarı saydam rengin opak hâli: yüzen çubuğun altından yazı sızmasın. */
export function opaque(color: string): string {
  const m = color.match(/^rgba\((\d+),\s*(\d+),\s*(\d+)/);
  return m ? `rgb(${m[1]},${m[2]},${m[3]})` : color.slice(0, 7);
}
