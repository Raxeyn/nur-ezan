import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '@/hooks/useTheme';
import { Icon } from './Icon';
import { Txt } from './Txt';

/** Sekme sayfalarının ortak başlığı. */
export function PageHeader({ title, subtitle, right, back }: { title: string; subtitle?: string; right?: ReactNode; /** Çubukta düğmesi olmayan sayfalar: ana ekrana dönüş */ back?: boolean }) {
  const theme = useTheme();
  return (
    <View className="mb-5 flex-row items-start justify-between">
      <View className="flex-1 pr-3">
        {back ? (
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))} hitSlop={12} className="mb-2 flex-row items-center self-start py-1" accessibilityRole="button" accessibilityLabel="Geri">
            <Icon name="chevron-back" size={20} color={theme.accent} />
            <Txt variant="accent" className="ml-0.5">
              Geri
            </Txt>
          </Pressable>
        ) : null}
        <Txt variant="title" accessibilityRole="header">
          {title}
        </Txt>
        {subtitle ? (
          <Txt variant="muted" className="mt-1">
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right}
    </View>
  );
}
