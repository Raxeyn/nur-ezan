import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { cancelAnimation, Easing, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSettings } from '@/context/SettingsContext';

/** Animasyon açık mı? Hafif Modda ve telefonun "animasyonları azalt" ayarında kapalıdır. */
export function useMotion(): boolean {
  const { settings } = useSettings();
  const reduced = useReducedMotion();
  return !settings.liteMode && !reduced;
}

/** Açılış: bir kez 0 → 1. Animasyon kapalıysa doğrudan 1. */
export function useEnter(on: boolean, duration = 1200, delay = 0): SharedValue<number> {
  const v = useSharedValue(on ? 0 : 1);
  useEffect(() => {
    v.value = on ? withDelay(delay, withTiming(1, { duration, easing: Easing.inOut(Easing.cubic) })) : 1;
  }, [on, duration, delay, v]);
  return v;
}

/**
 * Sürekli, sakin hareket. yoyo: 0 → 1 → 0 (nefes, salınım); değilse 0 → 1 baştan (dalga, parıltı).
 * Yalnızca ekran öndeyken çalışır: başka sekmeye geçilince durur, pil harcamaz.
 */
export function useLoop(on: boolean, duration: number, yoyo = true): SharedValue<number> {
  const v = useSharedValue(0);
  useFocusEffect(
    useCallback(() => {
      if (!on) return;
      v.value = 0;
      v.value = withRepeat(withTiming(1, { duration, easing: yoyo ? Easing.inOut(Easing.sin) : Easing.linear }), -1, yoyo);
      return () => {
        cancelAnimation(v);
        v.value = 0;
      };
    }, [on, duration, yoyo, v]),
  );
  return v;
}
