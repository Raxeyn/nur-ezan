import { Icon, type IconName } from '@/components/Icon';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { BottomSheet } from '@/components/BottomSheet';
import { HolyDays } from '@/components/HolyDays';
import { QiblaCompass } from '@/components/QiblaCompass';
import { Glass } from '@/components/Glass';
import { Springy } from '@/components/Springy';
import { Txt } from '@/components/Txt';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import type { HijriInfo } from '@/services/prayerTimeService';

/** En çok kullanılan altı sayfa: büyük, adı yazan düğmeler. */
export function QuickActions({ hijri }: { hijri?: HijriInfo }) {
  const theme = useTheme();
  const h = useHaptics();
  const [sheet, setSheet] = useState<'kible' | 'takvim' | null>(null);

  const items: { id: string; label: string; icon: IconName; onPress: () => void }[] = [
    { id: 'kible', label: 'Kıble', icon: 'kaaba', onPress: () => setSheet('kible') },
    { id: 'takip', label: 'Namaz takibi', icon: 'checkmark-circle-outline', onPress: () => router.navigate('/takip') },
    { id: 'abdest', label: 'Abdest', icon: 'water', onPress: () => router.push('/abdest') },
    { id: 'zikir', label: 'Zikir', icon: 'tesbih', onPress: () => router.navigate({ pathname: '/dualar-ramazan', params: { bolum: 'zikir' } }) },
    { id: 'takvim', label: 'Takvim', icon: 'calendar-outline', onPress: () => setSheet('takvim') },
    { id: 'radyo', label: 'Radyo', icon: 'radio-outline', onPress: () => router.navigate('/radyo') },
  ];

  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
        {items.map((it) => (
          <Springy
            key={it.id}
            outer={{ width: '33.333%', padding: 5 }}
            onPress={() => {
              h.tap();
              it.onPress();
            }}
            style={{ alignItems: 'center', justifyContent: 'center', minHeight: 92, borderRadius: 24, overflow: 'hidden', backgroundColor: theme.glass, borderWidth: 1, borderColor: theme.glassBorder }}
            accessibilityRole="button"
            accessibilityLabel={it.label}
          >
            <Glass radius={24} />
            <Icon name={it.icon} size={28} color={theme.accent} />
            <Txt variant="small" className="mt-1.5" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color: theme.text }}>
              {it.label}
            </Txt>
          </Springy>
        ))}
      </View>
      <BottomSheet visible={sheet === 'kible'} title="Kıble pusulası" onClose={() => setSheet(null)}>
        <QiblaCompass />
      </BottomSheet>
      <BottomSheet visible={sheet === 'takvim'} title="Hicrî takvim" onClose={() => setSheet(null)}>
        <HolyDays hijri={hijri} limit={6} />
      </BottomSheet>
    </>
  );
}
