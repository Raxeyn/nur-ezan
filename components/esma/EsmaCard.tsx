import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Springy } from '@/components/Springy';
import { Txt } from '@/components/Txt';
import { esmaOfDay } from '@/data/esma';
import { useHaptics } from '@/hooks/useHaptics';

/** Koyu yeşil ve altın: uygulama simgesinin renkleri, temaya göre değişmez */
export const ESMA_COLORS = { gradient: ['#031A15', '#083228', '#1D4A36'], gold: '#EBCB8B', text: '#FFF8E8', soft: '#D5DDCF' } as const;

/** Esmaül Hüsna'ya giriş: günün ismi. */
export function EsmaCard() {
  const h = useHaptics();
  const e = esmaOfDay();
  return (
    <Springy
      onPress={() => {
        h.tap();
        router.push('/esma');
      }}
      style={{ marginTop: 14, borderRadius: 24, overflow: 'hidden' }}
      accessibilityRole="button"
      accessibilityLabel={`Esmaül Hüsna, günün ismi: ${e.name}. ${e.meaning} 99 ismi aç`}
    >
      <LinearGradient colors={ESMA_COLORS.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 16, flexDirection: 'row', alignItems: 'center' }}>
        <View className="flex-1 pr-3">
          <Txt className="text-sm font-semibold" style={{ color: ESMA_COLORS.gold }}>
            Esmaül Hüsna, günün ismi
          </Txt>
          <Txt className="mt-1 text-lg font-bold" style={{ color: ESMA_COLORS.text }}>
            {e.name}
          </Txt>
          <Txt className="mt-1 text-sm" style={{ color: ESMA_COLORS.soft }}>
            {e.meaning}
          </Txt>
          <View className="mt-2 flex-row items-center">
            <Txt className="text-sm font-semibold" style={{ color: ESMA_COLORS.gold }}>
              99 ismi aç
            </Txt>
            <Icon name="chevron-forward" size={14} color={ESMA_COLORS.gold} />
          </View>
        </View>
        <Txt variant="arabic" numberOfLines={1} adjustsFontSizeToFit style={{ width: 118, fontSize: 32, lineHeight: 84, textAlign: 'center', color: ESMA_COLORS.gold }}>
          {e.arabic}
        </Txt>
      </LinearGradient>
    </Springy>
  );
}
