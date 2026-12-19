export type ThemePeriod = 'imsak' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi';
export type AppThemeId = 'vakit' | 'gece' | 'yesil' | 'ravza' | 'kehribar';

export interface Palette {
  period: ThemePeriod;
  label: string;
  gradient: [string, string, string];
  accent: string;
  accentSoft: string;
  text: string;
  textMuted: string;
  glass: string;
  glassBorder: string;
}

const base = {
  text: '#F7F1E3',
  textMuted: 'rgba(247,241,227,0.65)',
  glass: 'rgba(255,255,255,0.07)',
  glassBorder: 'rgba(255,255,255,0.14)',
};

export const PALETTES: Record<ThemePeriod, Palette> = {
  imsak: { ...base, period: 'imsak', label: 'Seher', gradient: ['#0B1026', '#1E2A5A', '#3B3170'], accent: '#F5C26B', accentSoft: '#FFE1A6' },
  ogle: { ...base, period: 'ogle', label: 'Gündüz', gradient: ['#06202B', '#0E3B4A', '#1B5866'], accent: '#FFD27A', accentSoft: '#FFEBC0' },
  ikindi: { ...base, period: 'ikindi', label: 'İkindi', gradient: ['#1A1208', '#3D2A12', '#6B4518'], accent: '#FFB547', accentSoft: '#FFD9A0' },
  aksam: { ...base, period: 'aksam', label: 'Akşam', gradient: ['#1B0B14', '#4A1C2A', '#8A3B2E'], accent: '#FFA24C', accentSoft: '#FFD0A3' },
  yatsi: { ...base, period: 'yatsi', label: 'Gece', gradient: ['#05060F', '#0D1230', '#1A1F4A'], accent: '#E8B86B', accentSoft: '#F7DDB0' },
};

export const CUSTOM_THEMES: Record<Exclude<AppThemeId, 'vakit'>, Palette> = {
  gece: {
    ...base,
    period: 'yatsi',
    label: 'Kâbe Gecesi',
    gradient: ['#060813', '#0F1633', '#1D254F'],
    accent: '#F5C26B',
    accentSoft: '#FFE6B3',
  },
  yesil: {
    ...base,
    period: 'ogle',
    label: 'Medine Yeşili',
    gradient: ['#041E17', '#0B3B2E', '#145844'],
    accent: '#F3C96B',
    accentSoft: '#FCE3A6',
  },
  ravza: {
    ...base,
    period: 'imsak',
    label: 'Ravza Turkuazı',
    gradient: ['#061A24', '#0E3647', '#175469'],
    accent: '#6EE7B7',
    accentSoft: '#A7F3D0',
  },
  kehribar: {
    ...base,
    period: 'aksam',
    label: 'Sıcak Kehribar',
    gradient: ['#1A0F08', '#3B2212', '#5C3419'],
    accent: '#FBBF24',
    accentSoft: '#FDE68A',
  },
};

export const THEME_OPTIONS: { id: AppThemeId; label: string; color: string }[] = [
  { id: 'vakit', label: 'Vakte Göre (Otomatik)', color: '#F5C26B' },
  { id: 'gece', label: 'Kâbe Gecesi', color: '#1D254F' },
  { id: 'yesil', label: 'Medine Yeşili', color: '#145844' },
  { id: 'ravza', label: 'Ravza Turkuazı', color: '#175469' },
  { id: 'kehribar', label: 'Sıcak Kehribar', color: '#8A4F22' },
];
