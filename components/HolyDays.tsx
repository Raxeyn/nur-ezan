import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { daysUntil, getUpcomingEvents, type ReligiousEvent } from '@/services/eventsService';
import { toDate, type HijriInfo } from '@/services/prayerTimeService';
import { Icon, type IconName } from './Icon';
import { StateView } from './StateView';
import { Txt } from './Txt';

const DATE_FMT = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
const ICONS: Record<ReligiousEvent['kind'], IconName> = { kandil: 'flame-outline', bayram: 'gift-outline', ramazan: 'moon-star', diger: 'calendar-outline' };

/** Bugünün hicrî tarihi ve yaklaşan mübarek günler. */
export function HolyDays({ hijri, limit = 10 }: { hijri?: HijriInfo; limit?: number }) {
  const theme = useTheme();
  const [events, setEvents] = useState<ReligiousEvent[] | null>(null);
  const year = hijri?.year;
  const load = useCallback(() => getUpcomingEvents(year).catch(() => []), [year]);
  useEffect(() => {
    let alive = true;
    void load().then((e) => alive && setEvents(e));
    return () => {
      alive = false;
    };
  }, [load]);

  return (
    <View>
      {hijri ? (
        <View className="flex-row items-center">
          <Icon name="moon-star" size={26} color={theme.accent} />
          <Txt className="ml-3 text-2xl font-bold">
            {hijri.day} {hijri.monthName} {hijri.year}
          </Txt>
        </View>
      ) : null}
      {!events ? (
        <StateView kind="loading" title="Takvim hazırlanıyor" />
      ) : events.length === 0 ? (
        <StateView
          kind="error"
          title="Takvim alınamadı"
          message="Mübarek günler için bir kez internet bağlantısı gerekiyor."
          action={{
            label: 'Tekrar dene',
            onPress: () => {
              setEvents(null);
              void load().then(setEvents);
            },
          }}
        />
      ) : (
        <View className="mt-3">
          {events.slice(0, limit).map((e, i) => {
            const d = daysUntil(e.date);
            return (
              <View key={e.id} className="flex-row items-center py-3" style={{ borderTopWidth: i ? 1 : 0, borderTopColor: theme.line }}>
                <Icon name={ICONS[e.kind]} color={theme.accent} />
                <View className="ml-3 flex-1 pr-3">
                  <Txt className="font-semibold">{e.name}</Txt>
                  <Txt variant="small">{DATE_FMT.format(toDate(e.date, '00:00'))}</Txt>
                </View>
                <Txt variant="accent">{d === 0 ? 'Bugün' : d === 1 ? 'Yarın' : `${d} gün`}</Txt>
              </View>
            );
          })}
        </View>
      )}
      <Txt variant="small" className="mt-2">
        Tarihler ±1 gün farklılık gösterebilir; kesin tarih için Diyanet takvimini esas al.
      </Txt>
    </View>
  );
}
