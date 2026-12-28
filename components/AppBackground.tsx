import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/hooks/useTheme';

/**
 * Vakte veya seçili temaya göre değişen yumuşak Apple-tarzı gradyan arka plan.
 * Keskin kenarlı daireler olmadan pürüzsüz dikey/çapraz ışık geçişi sunar.
 */
export function AppBackground({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const { settings, ready } = useSettings();
  const wasReady = useRef(ready);
  const [prev, setPrev] = useState(theme.gradient);
  const last = useRef(theme.gradient);
  const opacity = useSharedValue(1);

  useEffect(() => {
    // Açılışta kayıtlı ayar okununca gelen ilk tema geçişsiz uygulanır (koyudan açığa göz kırpmasın)
    const opening = !wasReady.current;
    wasReady.current = ready;
    if (last.current === theme.gradient) return;
    setPrev(last.current);
    last.current = theme.gradient;
    if (settings.liteMode || opening) {
      opacity.value = 1;
      return;
    }
    opacity.value = 0;
    opacity.value = withTiming(1, { duration: 1600 });
  }, [theme.gradient, settings.liteMode, ready, opacity]);

  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <LinearGradient colors={prev} style={StyleSheet.absoluteFill} start={{ x: 0.15, y: 0 }} end={{ x: 0.85, y: 1 }} />
      <Animated.View style={[StyleSheet.absoluteFill, fade]}>
        <LinearGradient colors={theme.gradient} style={StyleSheet.absoluteFill} start={{ x: 0.15, y: 0 }} end={{ x: 0.85, y: 1 }} />
      </Animated.View>
      {/* Üstten yumuşak ortam ışıltısı (keskin yuvarlak olmadan) */}
      <LinearGradient
        pointerEvents="none"
        colors={[theme.accent + (theme.mode === 'light' ? '10' : '14'), 'transparent']}
        style={styles.topSheen}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topSheen: { position: 'absolute', top: 0, left: 0, right: 0, height: 220 },
});
