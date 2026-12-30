import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { Icon } from '@/components/Icon';
import { Txt } from '@/components/Txt';
import { usePremium } from '@/context/PremiumContext';
import { useTheme } from '@/hooks/useTheme';
import type { PremiumFeature } from '@/services/premium';

/** Premium özelliği açık değilse içeriğin yerine ne işe yaradığını ve Premium düğmesini gösterir. */
export function PremiumGate({ feature, pitch, children }: { feature: PremiumFeature; pitch: string; children: ReactNode }) {
  const { can } = usePremium();
  const theme = useTheme();
  if (can(feature)) return <>{children}</>;
  return (
    <GlassCard className="mt-6" highlight>
      <View className="items-center py-4">
        <View className="h-14 w-14 items-center justify-center rounded-2xl" style={{ backgroundColor: theme.accent + '24' }}>
          <Icon name="sparkles-outline" size={26} color={theme.accent} />
        </View>
        <Txt className="mt-4 text-center">{pitch}</Txt>
        <Button className="mt-5 self-stretch" label="Taha Premium’u gör" onPress={() => router.push('/premium')} />
      </View>
    </GlassCard>
  );
}
