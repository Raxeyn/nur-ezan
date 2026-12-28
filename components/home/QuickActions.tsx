import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { BottomSheet } from '@/components/BottomSheet';
import { QiblaCompass } from '@/components/QiblaCompass';
import { Txt } from '@/components/Txt';
import { useSettings } from '@/context/SettingsContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { playUnifiedSound, stopSound } from '@/services/audioService';
import { daysUntil, getUpcomingEvents, type ReligiousEvent } from '@/services/eventsService';
import { toDate, type HijriInfo } from '@/services/prayerTimeService';

const DATE_FMT = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });

function HijriCalendar({ hijri }: { hijri?: HijriInfo }) {
  const theme = useTheme();
  const [events, setEvents] = useState<ReligiousEvent[] | null>(null);
  useEffect(() => {
    let alive = true;
    getUpcomingEvents(hijri?.year)
      .then((e) => alive && setEvents(e))
      .catch(() => alive && setEvents([]));
    return () => {
      alive = false;
    };
  }, [hijri?.year]);
  return (
    <>
      {hijri ? (
        <Txt style={{ fontSize: 24, lineHeight: 32, fontWeight: '700', color: theme.accent }}>
          {hijri.day} {hijri.monthName} {hijri.year}
        </Txt>
      ) : null}
      <Txt variant="muted" className="mb-2 mt-3">
        Yaklaşan mübarek günler
      </Txt>
      {!events ? (
        <Txt variant="muted">Takvim yükleniyor…</Txt>
      ) : events.length === 0 ? (
        <Txt variant="muted">Takvim için bir kez internet bağlantısı gerekiyor.</Txt>
      ) : (
        events.slice(0, 6).map((e, i) => {
          const d = daysUntil(e.date);
          return (
            <View key={e.id} className="flex-row items-center py-3" style={{ borderTopWidth: i ? 1 : 0, borderTopColor: theme.line }}>
              <View className="flex-1 pr-3">
                <Txt className="text-base font-semibold">{e.name}</Txt>
                <Txt variant="small">{DATE_FMT.format(toDate(e.date, '00:00'))}</Txt>
              </View>
              <Txt variant="accent">{d === 0 ? 'Bugün' : d === 1 ? 'Yarın' : `${d} gün`}</Txt>
            </View>
          );
        })
      )}
      <Txt variant="small" className="mt-3">
        Tarihler ±1 gün farklılık gösterebilir; kesin tarih için Diyanet takvimini esas alın.
      </Txt>
    </>
  );
}

/** Kıble, hicrî takvim, sesli ezan ve bildirim ayarları için dört kısa yol. */
export function QuickActions({ hijri }: { hijri?: HijriInfo }) {
  const theme = useTheme();
  const h = useHaptics();
  const { settings } = useSettings();
  const [sheet, setSheet] = useState<'kible' | 'takvim' | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => stopSound(), []);

  const toggleAdhan = async () => {
    if (playing) {
      stopSound();
      setPlaying(false);
      return;
    }
    const res = await playUnifiedSound(settings, settings.adhanSound);
    setPlaying(res.ok);
  };

  const items: { id: string; label: string; icon: keyof typeof Ionicons.glyphMap; active?: boolean; onPress: () => void }[] = [
    { id: 'kible', label: 'Kıble', icon: 'compass-outline', onPress: () => setSheet('kible') },
    { id: 'takvim', label: 'Takvim', icon: 'calendar-outline', onPress: () => setSheet('takvim') },
    { id: 'ezan', label: playing ? 'Durdur' : 'Ezan', icon: playing ? 'stop-circle-outline' : 'volume-high-outline', active: playing, onPress: () => void toggleAdhan() },
    { id: 'bildirim', label: 'Bildirim', icon: settings.adhanEnabled ? 'notifications-outline' : 'notifications-off-outline', onPress: () => router.push('/bildirim-ayar') },
  ];

  return (
    <>
      <View className="flex-row" style={{ gap: 10 }}>
        {items.map((it) => (
          <Pressable
            key={it.id}
            onPress={() => {
              h.tap();
              it.onPress();
            }}
            className="flex-1 items-center justify-center active:opacity-80"
            style={{ minHeight: 70, borderRadius: 18, backgroundColor: it.active ? theme.accent + '26' : theme.glass, borderWidth: 1, borderColor: it.active ? theme.accent : theme.glassBorder }}
            accessibilityRole="button"
            accessibilityLabel={it.id === 'ezan' ? (playing ? 'Ezanı durdur' : 'Seçili ezanı dinle') : it.label}
          >
            <Ionicons name={it.icon} size={22} color={theme.accent} />
            <Txt variant="small" className="mt-1.5" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color: theme.text }}>
              {it.label}
            </Txt>
          </Pressable>
        ))}
      </View>
      <BottomSheet visible={sheet === 'kible'} title="Kıble pusulası" onClose={() => setSheet(null)}>
        <QiblaCompass />
      </BottomSheet>
      <BottomSheet visible={sheet === 'takvim'} title="Hicrî takvim" onClose={() => setSheet(null)}>
        <HijriCalendar hijri={hijri} />
      </BottomSheet>
    </>
  );
}
