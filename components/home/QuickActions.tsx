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

/** Kıble, hicrî takvim, sesli ezan ve bildirim ayarları için dört kısa yol. */
export function QuickActions({ hijri }: { hijri?: HijriInfo }) {
  const theme = useTheme();
  const h = useHaptics();
  const { settings } = useSettings();
  const [sheet, setSheet] = useState<'kible' | 'takvim' | null>(null);
  const audio = useAudio();
  const playing = audio.key === `ses:${settings.adhanSound}` && (audio.status === 'playing' || audio.status === 'loading');

  const items: { id: string; label: string; icon: IconName; active?: boolean; onPress: () => void }[] = [
    { id: 'kible', label: 'Kıble', icon: 'kaaba', onPress: () => setSheet('kible') },
    { id: 'takvim', label: 'Takvim', icon: 'calendar-outline', onPress: () => setSheet('takvim') },
    { id: 'ezan', label: playing ? 'Durdur' : 'Ezan', icon: playing ? 'stop' : 'volume-high-outline', active: playing, onPress: () => void toggleUnifiedSound(settings, settings.adhanSound) },
    { id: 'bildirim', label: 'Bildirim', icon: settings.adhanEnabled ? 'notifications-outline' : 'notifications-off-outline', onPress: () => router.push('/bildirim-ayar') },
  ];

  return (
    <>
      <View className="flex-row" style={{ gap: 10 }}>
        {items.map((it) => (
          <Springy
            key={it.id}
            outer={{ flex: 1 }}
            onPress={() => {
              h.tap();
              it.onPress();
            }}
            style={{ alignItems: 'center', justifyContent: 'center', minHeight: 82, borderRadius: 24, overflow: 'hidden', backgroundColor: theme.glass, borderWidth: 1, borderColor: it.active ? tint(theme.accent, 0.6) : theme.glassBorder }}
            accessibilityRole="button"
            accessibilityLabel={it.id === 'ezan' ? (playing ? 'Ezanı durdur' : 'Seçili ezanı dinle') : it.label}
          >
            <Glass radius={24} tone={it.active ? theme.accent : undefined} />
            <Icon name={it.icon} size={26} color={theme.accent} />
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
