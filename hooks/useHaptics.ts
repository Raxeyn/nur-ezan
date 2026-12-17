import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';
import { useSettings } from '@/context/SettingsContext';

export function useHaptics() {
  const { settings } = useSettings();
  const on = settings.haptics;
  const tap = useCallback(() => on && void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}), [on]);
  const medium = useCallback(() => on && void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}), [on]);
  const heavy = useCallback(() => on && void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}), [on]);
  const success = useCallback(() => on && void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}), [on]);
  const select = useCallback(() => on && void Haptics.selectionAsync().catch(() => {}), [on]);
  return { tap, medium, heavy, success, select };
}
