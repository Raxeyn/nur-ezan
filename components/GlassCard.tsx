import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/hooks/useTheme';
import { Glass, tint } from './Glass';

interface Props {
  children: ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  /** vurgulu (altın kenarlı) kart */
  highlight?: boolean;
  /** Satır listesi: satırların kendi boşluğu olduğu için üst/alt boşluk küçülür */
  dense?: boolean;
}

/**
 * Apple-tarzı modern cam kart. İnce üst ışık çizgisi ve yumuşak yuvarlatılmış köşeler içerir.
 */
export function GlassCard({ children, className = '', style, highlight, dense }: Props) {
  const { settings } = useSettings();
  const theme = useTheme();
  const useBlur = Platform.OS === 'ios' && !settings.liteMode;
  const border = highlight ? tint(theme.accent, 0.42) : theme.glassBorder;

  return (
    <View
      className={`overflow-hidden rounded-[26px] ${className}`}
      style={[
        {
          borderWidth: 1,
          borderColor: border,
          backgroundColor: useBlur ? 'transparent' : theme.glass,
          shadowColor: '#000',
          shadowOpacity: settings.liteMode ? 0 : theme.mode === 'light' ? 0.08 : 0.22,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
        },
        style,
      ]}
    >
      {useBlur && <BlurView intensity={32} tint={theme.mode === 'light' ? 'light' : 'dark'} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />}
      <Glass radius={26} tone={highlight ? theme.accent : undefined} strength={0.1} />
      <View className={dense ? 'px-4 py-1' : 'p-4'}>{children}</View>
    </View>
  );
}
