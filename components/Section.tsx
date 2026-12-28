import type { ReactNode } from 'react';
import { View } from 'react-native';
import { GlassCard } from './GlassCard';
import { Txt } from './Txt';

/** Başlıklı ayar kartı (Ayarlar ve düzenleme ekranlarında ortak). dense: yalnızca ayar satırlarından oluşan liste. */
export function Section({ title, children, hint, dense }: { title: string; children: ReactNode; hint?: string; dense?: boolean }) {
  return (
    <View className="mt-7">
      <Txt className="mb-2.5 ml-1 text-base font-semibold" accessibilityRole="header">
        {title}
      </Txt>
      <GlassCard dense={dense}>{children}</GlassCard>
      {hint ? (
        <Txt variant="small" className="ml-1 mt-2">
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}
