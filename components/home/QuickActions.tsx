import { Icon, type IconName } from '@/components/Icon';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { BottomSheet } from '@/components/BottomSheet';
import { HolyDays } from '@/components/HolyDays';
import { QiblaCompass } from '@/components/QiblaCompass';
import { Glass, tint } from '@/components/Glass';
import { Springy } from '@/components/Springy';
import { Txt } from '@/components/Txt';
import { useSettings } from '@/context/SettingsContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { toggleUnifiedSound, useAudio } from '@/services/audioService';
import type { HijriInfo } from '@/services/prayerTimeService';

/** En çok kullanılan yedi yer ve hepsinin listesi. */
export function QuickActions({ hijri }: { hijri?: HijriInfo }) {
  const theme = useTheme();
  const h = useHaptics();
  const { settings } = useSettings();
  const [sheet, setSheet] = useState<'kible' | 'takvim' | null>(null);
  const audio = useAudio();
  const playing = audio.key === `ses:${settings.adhanSound}` && (audio.status === 'playing' || audio.status === 'loading');

  const items: { id: string; label: string; icon: IconName; active?: boolean; onPress: () => void }[] = [
    { id: 'kible', label: 'Kıble', icon: 'kaaba', onPress: () => setSheet('kible') },
    { id: 'abdest', label: 'Abdest', icon: 'water', onPress: () => router.push('/abdest') },
    { id: 'zikir', label: 'Zikir', icon: 'tesbih', onPress: () => router.navigate({ pathname: '/dualar-ramazan', params: { bolum: 'zikir' } }) },
    { id: 'takvim', label: 'Takvim', icon: 'calendar-outline', onPress: () => setSheet('takvim') },
    { id: 'ezan', label: playing ? 'Durdur' : 'Ezan dinle', icon: playing ? 'stop' : 'volume-high-outline', active: playing, onPress: () => void toggleUnifiedSound(settings, settings.adhanSound) },
    { id: 'bildirim', label: 'Bildirim', icon: settings.adhanEnabled ? 'notifications-outline' : 'notifications-off-outline', onPress: () => router.push('/bildirim-ayar') },
    { id: 'kilit', label: 'Kilit ekranı', icon: 'lock-screen', onPress: () => router.push('/kilit-ekrani') },
    { id: 'hepsi', label: 'Hepsi', icon: 'grid-outline', onPress: () => router.push('/hepsi') },
  ];

  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
        {items.map((it) => (
          <Springy
            key={it.id}
            outer={{ width: '25%', padding: 4 }}
            onPress={() => {
              h.tap();
              it.onPress();
            }}
            style={{ alignItems: 'center', justifyContent: 'center', minHeight: 86, borderRadius: 24, overflow: 'hidden', backgroundColor: theme.glass, borderWidth: 1, borderColor: it.active ? tint(theme.accent, 0.6) : theme.glassBorder }}
            accessibilityRole="button"
            accessibilityLabel={it.label}
          >
            <Glass radius={24} />
            <Icon name={it.icon} size={26} color={theme.accent} />
            <Txt variant="small" className="mt-1.5" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={1.1} style={{ color: theme.text, paddingHorizontal: 4 }}>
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
