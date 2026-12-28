import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { ScrollView, type RefreshControlProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MINI_PLAYER_SPACE, useMiniPlayerVisible } from './MiniPlayer';
import { useTheme } from '@/hooks/useTheme';
import { AppBackground } from './AppBackground';

/** Sayfa kenar boşlukları: üst çentik, alt sekme çubuğu ve (açıksa) mini oynatıcı içeriği kapatmaz. */
export function usePagePadding() {
  const insets = useSafeAreaInsets();
  const mini = useMiniPlayerVisible();
  return { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 110 + (mini ? MINI_PLAYER_SPACE : 0), paddingHorizontal: 18 };
}

export function Screen({ children, refreshControl, tabFade }: { children: ReactNode; /** Yüzen sekme çubuğunun arkasında içerik yumuşakça kaybolur */ tabFade?: boolean; refreshControl?: React.ReactElement<RefreshControlProps> }) {
  const padding = usePagePadding();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const floor = theme.gradient[2];
  // Kaydırılan yazılar saatin ve pil simgesinin altına girmesin
  const [scrolled, setScrolled] = useState(false);
  return (
    <AppBackground>
      <ScrollView contentContainerStyle={padding} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" refreshControl={refreshControl} scrollEventThrottle={64} onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 10)}>
        {children}
      </ScrollView>
      {scrolled ? <LinearGradient pointerEvents="none" colors={[theme.gradient[0], theme.gradient[0], `${theme.gradient[0]}00`]} locations={[0, 0.7, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: insets.top + 14 }} /> : null}
      {tabFade ? <LinearGradient pointerEvents="none" colors={[`${floor}00`, floor, floor]} locations={[0, 0.55, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: insets.bottom + 96 }} /> : null}
    </AppBackground>
  );
}
