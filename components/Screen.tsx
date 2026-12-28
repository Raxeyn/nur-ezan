import type { ReactNode } from 'react';
import { ScrollView, type RefreshControlProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MINI_PLAYER_SPACE, useMiniPlayerVisible } from './MiniPlayer';
import { AppBackground } from './AppBackground';

/** Sayfa kenar boşlukları: üst çentik, alt sekme çubuğu ve (açıksa) mini oynatıcı içeriği kapatmaz. */
export function usePagePadding() {
  const insets = useSafeAreaInsets();
  const mini = useMiniPlayerVisible();
  return { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 110 + (mini ? MINI_PLAYER_SPACE : 0), paddingHorizontal: 18 };
}

export function Screen({ children, refreshControl }: { children: ReactNode; refreshControl?: React.ReactElement<RefreshControlProps> }) {
  const padding = usePagePadding();
  return (
    <AppBackground>
      <ScrollView contentContainerStyle={padding} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" refreshControl={refreshControl}>
        {children}
      </ScrollView>
    </AppBackground>
  );
}
