import { Icon } from './Icon';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { usePrayer } from '@/context/PrayerContext';
import { useTracker } from '@/context/TrackerContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotion } from '@/hooks/useMotion';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { ymd } from '@/services/prayerTimeService';
import { hasStarted, isPrayed, NAMAZ_LABELS, prayedCount, streakOf, TRACKED } from '@/services/prayerTracker';
import { GlassCard } from './GlassCard';
import { Txt } from './Txt';

/** Ana ekrandaki hızlı namaz takibi: beş vakit, tek dokunuşla "kıldım". */
export function TrackerCard() {
  const theme = useTheme();
  const h = useHaptics();
  const motion = useMotion();
  const { today } = usePrayer();
  const { tracker, mark } = useTracker();
  const now = useNow(30000);
  const date = ymd(now);
  const marks = tracker.days[date];
  const streak = streakOf(tracker, date);

  return (
    <GlassCard className="mt-4">
      <Pressable onPress={() => router.navigate('/takip')} className="flex-row items-center" accessibilityRole="button" accessibilityLabel="Namaz takibini aç">
        <View className="flex-1">
          <Txt className="font-semibold">Namaz takibi</Txt>
          <Txt variant="small" className="mt-0.5">
            Bugün {prayedCount(marks)}/5{streak > 0 ? ` · Seri ${streak} gün` : ''}
          </Txt>
        </View>
        <Icon name="chevron-forward" size={18} color={theme.textMuted} />
      </Pressable>
      <View className="mt-3 flex-row justify-between">
        {TRACKED.map((p) => {
          const m = marks?.[p];
          const prayed = isPrayed(m);
          const open = hasStarted(date, p, today, now);
          return (
            <Pressable
              key={p}
              disabled={!open}
              onPress={() => {
                if (m && !prayed) {
                  // Kılınmadı / muaf işareti yanlışlıkla değişmesin: ayrıntı ekranında düzenlenir
                  router.navigate('/takip');
                  return;
                }
                if (prayed) h.select();
                else h.success();
                mark(date, p, prayed ? null : 'kilindi');
              }}
              className="flex-1 items-center"
              style={{ opacity: open ? 1 : 0.4 }}
              accessibilityRole="checkbox"
              accessibilityLabel={`${NAMAZ_LABELS[p]} namazı`}
              accessibilityState={{ checked: prayed, disabled: !open }}
            >
              <View
                className="h-11 w-11 items-center justify-center rounded-full"
                style={{ backgroundColor: prayed ? theme.accent : theme.fill, borderWidth: 1.5, borderColor: prayed ? theme.accent : theme.glassBorder }}
              >
                {prayed ? (
                  <Animated.View entering={motion ? ZoomIn.springify().damping(12) : undefined}>
                    <Icon name="checkmark" size={22} color={theme.onAccent} />
                  </Animated.View>
                ) : m ? <Icon name={m === 'muaf' ? 'remove' : 'close'} size={20} color={theme.textMuted} /> : null}
              </View>
              <Txt variant="small" className="mt-1.5">
                {NAMAZ_LABELS[p]}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </GlassCard>
  );
}
