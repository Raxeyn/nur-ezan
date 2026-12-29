import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Springy } from '@/components/Springy';
import { Txt } from '@/components/Txt';
import type { PrayerKey } from '@/constants/prayers';
import { ayahRange, TAHA, tahaStop } from '@/data/taha';
import { useHaptics } from '@/hooks/useHaptics';
import { surahReading } from '@/services/quranService';
import { TahaMark } from './TahaMark';

/** Ana ekran: içinde bulunulan vaktin Tâhâ durağı. Renkleri simgeyle aynıdır, temaya göre değişmez. */
export function TahaCard({ current }: { current?: PrayerKey }) {
  const h = useHaptics();
  const stop = tahaStop(current);
  const reading = stop.ayahs.map((n) => surahReading(TAHA)[n - 1]).join('. ');
  return (
    <Springy
      onPress={() => {
        h.tap();
        router.push('/taha');
      }}
      style={{ marginTop: 14, borderRadius: 24, overflow: 'hidden' }}
      accessibilityRole="button"
      accessibilityLabel={`Vaktin ışığı: ${stop.title}, Tâhâ ${ayahRange(stop)}. ayet. Aç`}
    >
      <LinearGradient colors={['#15122F', '#2B1C4C', '#5A3148']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 16, flexDirection: 'row', alignItems: 'center' }}>
        <View className="flex-1 pr-3">
          <Txt className="text-sm font-semibold" style={{ color: '#FFC56B' }}>
            Vaktin ışığı
          </Txt>
          <Txt className="mt-1 text-lg font-bold" style={{ color: '#FFF6E2' }}>
            {stop.title}
          </Txt>
          <Txt className="mt-1 text-sm" numberOfLines={2} style={{ color: '#E6D7D6' }}>
            {reading}
          </Txt>
          <View className="mt-2 flex-row items-center">
            <Txt className="text-sm font-semibold" style={{ color: '#FFC56B' }}>
              Tâhâ {ayahRange(stop)}
            </Txt>
            <Icon name="chevron-forward" size={14} color="#FFC56B" />
          </View>
        </View>
        <TahaMark size={92} ink="#FFF0D2" />
      </LinearGradient>
    </Springy>
  );
}
