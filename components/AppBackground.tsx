import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/hooks/useTheme';

/**
 * Vakte göre değişen gradyan arka plan. Vakit değişince eski ve yeni gradyan
 * arasında yumuşak geçiş yapılır; Hafif Modda geçiş animasyonsuzdur.
 */
export function AppBackground({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const { settings } = useSettings();
  const [prev, setPrev] = useState(theme.gradient);
  const last = useRef(theme.gradient);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (last.current === theme.gradient) return;
    setPrev(last.current);
    last.current = theme.gradient;
    if (settings.liteMode) {
      opacity.value = 1;
      return;
    }
    opacity.value = 0;
    opacity.value = withTiming(1, { duration: 1800 });
  }, [theme.gradient, settings.liteMode, opacity]);

  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <View style={styles.root}>
      <LinearGradient colors={prev} style={StyleSheet.absoluteFill} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} />
      <Animated.View style={[StyleSheet.absoluteFill, fade]}>
        <LinearGradient colors={theme.gradient} style={StyleSheet.absoluteFill} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} />
      </Animated.View>
      {/* sıcak altın ışıltı */}
      <View pointerEvents="none" style={[styles.glow, { backgroundColor: theme.accent }]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B0E1A' },
  glow: { position: 'absolute', top: -120, right: -80, width: 260, height: 260, borderRadius: 130, opacity: 0.08 },
});
