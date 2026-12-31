import { createContext, createElement, useContext, useMemo, type ReactNode } from 'react';
import { applyAccent, CUSTOM_THEMES, fontScaleValue, PALETTES, type Theme, type ThemePeriod } from '@/constants/theme';
import type { PrayerKey } from '@/constants/prayers';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { getCurrentAndNext } from '@/services/prayerTimeService';
import { useNow } from './useNow';

/** Vakit → günün ışığı */
export const PERIOD_FOR: Record<PrayerKey, ThemePeriod> = {
  imsak: 'imsak',
  gunes: 'ogle',
  ogle: 'ogle',
  ikindi: 'ikindi',
  aksam: 'aksam',
  yatsi: 'yatsi',
};

function fallbackPeriod(h: number): ThemePeriod {
  if (h < 5) return 'yatsi';
  if (h < 7) return 'imsak';
  if (h < 15) return 'ogle';
  if (h < 18) return 'ikindi';
  if (h < 20) return 'aksam';
  return 'yatsi';
}

/**
 * Seçili temayı hesaplar:
 *  - 'vakit': günün vaktine göre otomatik (Seher / Gündüz / İkindi / Akşam / Gece tonları)
 *  - diğerleri: sabit
 * Ayarlardaki vurgu rengi ve yazı boyutu ölçeği üstüne uygulanır.
 */
function useResolvedTheme(): Theme {
  const { days } = usePrayer();
  const { settings } = useSettings();
  const now = useNow(60000);

  const auto = !settings.appTheme || settings.appTheme === 'vakit';
  let key: string = settings.appTheme;
  if (auto) {
    const { current } = getCurrentAndNext(days, now);
    key = `vakit:${current ? PERIOD_FOR[current.key] : fallbackPeriod(now.getHours())}`;
  }

  return useMemo(() => {
    const base = key.startsWith('vakit:') ? PALETTES[key.slice(6) as ThemePeriod] : (CUSTOM_THEMES[key as keyof typeof CUSTOM_THEMES] ?? PALETTES.yatsi);
    return { ...applyAccent(base, settings.accent), fontScale: fontScaleValue(settings.fontScale), iconStyle: settings.iconStyle, glossy: settings.glass === 'cam' };
  }, [key, settings.accent, settings.fontScale, settings.iconStyle, settings.glass]);
}

const ThemeCtx = createContext<Theme | null>(null);

/** Tema bir kez hesaplanıp dağıtılır (önceden her yazı ve simge kendi zamanlayıcısını kuruyordu). */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return createElement(ThemeCtx.Provider, { value: useResolvedTheme() }, children);
}

export function useTheme(): Theme {
  const theme = useContext(ThemeCtx);
  if (!theme) throw new Error('useTheme, ThemeProvider içinde kullanılmalı');
  return theme;
}
