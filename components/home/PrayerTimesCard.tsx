import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import { GlassCard } from '@/components/GlassCard';
import { Txt } from '@/components/Txt';
import { PRAYER_LABELS, PRAYER_ORDER, type PrayerKey } from '@/constants/prayers';
import { useTheme } from '@/hooks/useTheme';
import type { DayTimes, PrayerMoment } from '@/services/prayerTimeService';

const ICONS: Record<PrayerKey, keyof typeof Ionicons.glyphMap> = {
  imsak: 'cloudy-night-outline',
  gunes: 'partly-sunny-outline',
  ogle: 'sunny-outline',
  ikindi: 'sunny',
  aksam: 'moon-outline',
  yatsi: 'moon',
};

/** Günün altı vakti: sıradaki vurgulu, içinde bulunulan "şimdi", geçenler soluk. */
export function PrayerTimesCard({ today, current, next }: { today?: DayTimes; current?: PrayerMoment; next?: PrayerMoment }) {
  const theme = useTheme();
  const nextIndex = next && today && next.day.date === today.date ? PRAYER_ORDER.indexOf(next.key) : -1;
  return (
    <GlassCard>
      {PRAYER_ORDER.map((key, i) => {
        const isNext = i === nextIndex;
        const isNow = current?.key === key && current.day.date === today?.date;
        // Yatsıdan sonra (sıradaki yarının imsağı) bugünün bütün vakitleri geçmiştir
        const past = !!today && !isNow && (nextIndex === -1 || i < nextIndex);
        const color = isNext ? theme.accent : theme.text;
        return (
          <View
            key={key}
            className="flex-row items-center px-3"
            style={{ minHeight: 46, borderRadius: 14, opacity: past ? 0.5 : 1, backgroundColor: isNext ? theme.accent + '22' : 'transparent' }}
            accessible
            accessibilityLabel={`${PRAYER_LABELS[key]} ${today?.times[key] ?? 'bilinmiyor'}${isNext ? ', sıradaki' : isNow ? ', şu anki vakit' : ''}`}
          >
            <Ionicons name={ICONS[key]} size={19} color={isNext ? theme.accent : theme.textMuted} />
            <Txt className="ml-3 flex-1 text-base" numberOfLines={1} style={{ color, fontWeight: isNext || isNow ? '700' : '500' }}>
              {PRAYER_LABELS[key]}
            </Txt>
            {isNext || isNow ? (
              <Txt variant="small" className="mr-3" style={{ color: isNext ? theme.accent : theme.textMuted }}>
                {isNext ? 'sıradaki' : 'şimdi'}
              </Txt>
            ) : null}
            <Txt className="text-base" style={{ minWidth: 52, textAlign: 'right', color, fontVariant: ['tabular-nums'], fontWeight: isNext || isNow ? '700' : '600' }}>
              {today?.times[key] ?? '--:--'}
            </Txt>
          </View>
        );
      })}
    </GlassCard>
  );
}
