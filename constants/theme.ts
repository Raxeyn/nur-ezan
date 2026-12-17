export type ThemePeriod = 'imsak' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi';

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
  textMuted: 'rgba(247,241,227,0.62)',
  glass: 'rgba(255,255,255,0.07)',
  glassBorder: 'rgba(255,255,255,0.13)',
};

export const PALETTES: Record<ThemePeriod, Palette> = {
  imsak: { ...base, period: 'imsak', label: 'Seher', gradient: ['#0B1026', '#1E2A5A', '#3B3170'], accent: '#F5C26B', accentSoft: '#FFE1A6' },
  ogle: { ...base, period: 'ogle', label: 'Gündüz', gradient: ['#06202B', '#0E3B4A', '#1B5866'], accent: '#FFD27A', accentSoft: '#FFEBC0' },
  ikindi: { ...base, period: 'ikindi', label: 'İkindi', gradient: ['#1A1208', '#3D2A12', '#6B4518'], accent: '#FFB547', accentSoft: '#FFD9A0' },
  aksam: { ...base, period: 'aksam', label: 'Akşam', gradient: ['#1B0B14', '#4A1C2A', '#8A3B2E'], accent: '#FFA24C', accentSoft: '#FFD0A3' },
  yatsi: { ...base, period: 'yatsi', label: 'Gece', gradient: ['#05060F', '#0D1230', '#1A1F4A'], accent: '#E8B86B', accentSoft: '#F7DDB0' },
};
