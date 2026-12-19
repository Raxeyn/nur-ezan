import type { ReactNode } from 'react';
import { View } from 'react-native';
import { GlassCard } from './GlassCard';
import { Txt } from './Txt';

/** Başlıklı ayar kartı (Ayarlar ve düzenleme ekranlarında ortak). */
export function Section({ title, children, hint }: { title: string; children: ReactNode; hint?: string }) {
  return (
    <View className="mt-6">
      <Txt variant="accent" className="mb-2 ml-1">
        {title.toLocaleUpperCase('tr-TR')}
      </Txt>
      <GlassCard>{children}</GlassCard>
      {hint ? (
        <Txt variant="small" className="ml-1 mt-2">
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}
