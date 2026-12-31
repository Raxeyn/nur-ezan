import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;

/** Renge saydamlık ekler (#RRGGBB + 0–1). */
export const tint = (hex: string, a: number) => hex + Math.round(Math.min(1, Math.max(0, a)) * 255).toString(16).padStart(2, '0');

/**
 * Cam yüzey: içine konduğu kutunun (overflow: hidden) zeminine renk, üstten süzülen ışık ve parlak üst kenar ekler.
 * tone: vurgu renginde cam; strength: 0–1 renk yoğunluğu.
 */
export function Glass({ radius, tone, strength = 0.24 }: { radius: number; tone?: string; strength?: number }) {
  const theme = useTheme();
  const light = theme.mode === 'light';
  if (!theme.glossy) return tone ? <View pointerEvents="none" style={[FILL, { backgroundColor: tint(tone, strength) }]} /> : null;
  return (
    <View pointerEvents="none" style={FILL}>
      {tone ? <LinearGradient colors={[tint(tone, strength * 1.35), tint(tone, strength * 0.7)]} style={FILL} /> : null}
      <LinearGradient colors={light ? ['rgba(255,255,255,0.75)', 'rgba(255,255,255,0.1)'] : ['rgba(255,255,255,0.13)', 'rgba(255,255,255,0.02)']} locations={[0, 0.7]} style={FILL} />
      {/* Üst kenardaki ışık: köşelere doğru söner */}
      <LinearGradient
        colors={['rgba(255,255,255,0)', light ? 'rgba(255,255,255,1)' : 'rgba(255,255,255,0.42)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ position: 'absolute', top: 0, left: radius * 0.6, right: radius * 0.6, height: 1 }}
      />
    </View>
  );
}
