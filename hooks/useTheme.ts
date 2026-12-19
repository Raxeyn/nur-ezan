import { useMemo } from 'react';
import { CUSTOM_THEMES, PALETTES, type Palette, type ThemePeriod } from '@/constants/theme';
import type { PrayerKey } from '@/constants/prayers';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { getCurrentAndNext } from '@/services/prayerTimeService';
import { useNow } from './useNow';

const PERIOD_FOR: Record<PrayerKey, ThemePeriod> = {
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
 * Seçili tema ('vakit' ise günün vaktine göre otomatik, değilse seçilen özel tema) paletini döndürür.
 */
export function useTheme(): Palette {
  const { days } = usePrayer();
  const { settings } = useSettings();
  const now = useNow(60000);
  const minuteKey = Math.floor(now.getTime() / 60000);

  return useMemo(() => {
    if (settings.appTheme && settings.appTheme !== 'vakit') {
      return CUSTOM_THEMES[settings.appTheme] ?? PALETTES.yatsi;
    }
    const { current } = getCurrentAndNext(days, now);
    const period = current ? PERIOD_FOR[current.key] : fallbackPeriod(now.getHours());
    return PALETTES[period];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, minuteKey, settings.appTheme]);
}
