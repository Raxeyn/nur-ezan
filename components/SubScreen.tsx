import { Icon } from './Icon';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from './Screen';
import { Txt } from './Txt';

/** Sekmelerin dışındaki düzenleme ekranları için geri düğmeli başlıklı sayfa. */
export function SubScreen({ title, subtitle, back = 'Ayarlar', children }: { title: string; subtitle?: string; /** Geri düğmesinin yazısı */ back?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <Screen>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/ayarlar'))} hitSlop={12} className="mb-2 flex-row items-center self-start py-1" accessibilityRole="button" accessibilityLabel="Geri">
        <Icon name="chevron-back" size={20} color={theme.accent} />
        <Txt variant="accent" className="ml-0.5">
          {back}
        </Txt>
      </Pressable>
      <Txt variant="title">{title}</Txt>
      {subtitle ? (
        <Txt variant="muted" className="mt-1">
          {subtitle}
        </Txt>
      ) : null}
      {children}
    </Screen>
  );
}
