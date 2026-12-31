import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { BottomSheet } from '@/components/BottomSheet';
import { Chip } from '@/components/Chip';
import { Glass, tint } from '@/components/Glass';
import { GlassCard } from '@/components/GlassCard';
import { Icon, type IconName } from '@/components/Icon';
import { Txt } from '@/components/Txt';
import { usePrayer } from '@/context/PrayerContext';
import { useTracker } from '@/context/TrackerContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotion } from '@/hooks/useMotion';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { progressOf, QURAN_GOALS, setGoals, useProgress, ZIKIR_GOALS } from '@/services/dailyProgress';
import { ymd } from '@/services/prayerTimeService';
import { hasStarted, isPrayed, NAMAZ_LABELS, prayedCount, streakOf, TRACKED } from '@/services/prayerTracker';

const NUM = new Intl.NumberFormat('tr-TR');
const RING = 46;
const R = 20;
const C = 2 * Math.PI * R;

/** Halkalı küçük hedef: simge, değer ve ad */
function Goal({ icon, label, value, goal, unit, onPress }: { icon: IconName; label: string; value: number; goal: number; unit: string; onPress: () => void }) {
  const theme = useTheme();
  const ratio = Math.min(1, goal > 0 ? value / goal : 0);
  return (
    <Pressable onPress={onPress} className="flex-1 flex-row items-center active:opacity-70" accessibilityRole="button" accessibilityLabel={`${label}: ${value} / ${goal} ${unit}`}>
      <View style={{ width: RING, height: RING, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={RING} height={RING} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={theme.fillStrong} strokeWidth={4} fill="none" />
          {ratio > 0 ? <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={theme.accent} strokeWidth={4} strokeLinecap="round" fill="none" strokeDasharray={`${C} ${C}`} strokeDashoffset={C * (1 - ratio)} /> : null}
        </Svg>
        <Icon name={ratio >= 1 ? 'checkmark' : icon} size={18} color={theme.accent} />
      </View>
      <View className="ml-2.5 flex-1">
        <Txt variant="small" numberOfLines={1}>
          {label}
        </Txt>
        <Txt className="font-bold" numberOfLines={1} style={{ fontVariant: ['tabular-nums'] }}>
          {NUM.format(value)}
          <Txt variant="small"> / {NUM.format(goal)}</Txt>
        </Txt>
      </View>
    </Pressable>
  );
}

/** Bugün: tek dokunuşla namaz takibi, altında Kur'an ve zikir hedefi. */
export function TodayCard() {
  const theme = useTheme();
  const h = useHaptics();
  const motion = useMotion();
  const { today } = usePrayer();
  const { tracker, mark } = useTracker();
  const progress = useProgress();
  const now = useNow(30000);
  const [goals, setGoalsOpen] = useState(false);
  const date = ymd(now);
  const marks = tracker.days[date];
  const streak = streakOf(tracker, date);
  const day = progressOf(progress, date);

  return (
    <GlassCard>
      <Pressable onPress={() => router.navigate('/takip')} className="flex-row items-center active:opacity-70" accessibilityRole="button" accessibilityLabel="Namaz takibini aç">
        <Txt className="flex-1 text-lg font-bold">Bugün</Txt>
        {streak > 0 ? (
          <View className="mr-1 flex-row items-center">
            <Icon name="flame-outline" size={16} color={theme.accent} />
            <Txt variant="accent" className="ml-1">
              {streak} gün
            </Txt>
          </View>
        ) : (
          <Txt variant="muted" className="mr-1">
            {prayedCount(marks)}/5 vakit
          </Txt>
        )}
        <Icon name="chevron-forward" size={18} color={theme.textMuted} />
      </Pressable>
      <View className="mt-4 flex-row justify-between">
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
              style={{ opacity: open ? 1 : 0.45 }}
              accessibilityRole="checkbox"
              accessibilityLabel={`${NAMAZ_LABELS[p]} namazı`}
              accessibilityState={{ checked: prayed, disabled: !open }}
            >
              <View style={{ width: 48, height: 48, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: prayed ? theme.accent : theme.fill, borderWidth: 1, borderColor: prayed ? theme.accent : open ? tint(theme.accent, 0.4) : theme.glassBorder }}>
                <Glass radius={24} />
                {prayed ? (
                  <Animated.View entering={motion ? ZoomIn.springify().damping(12) : undefined}>
                    <Icon name="checkmark" size={24} color={theme.onAccent} strokeWidth={2.6} />
                  </Animated.View>
                ) : m ? (
                  <Icon name={m === 'muaf' ? 'remove' : 'close'} size={20} color={theme.textMuted} />
                ) : null}
              </View>
              <Txt variant="small" className="mt-1.5" style={prayed ? { color: theme.accent, fontWeight: '600' } : undefined}>
                {NAMAZ_LABELS[p]}
              </Txt>
            </Pressable>
          );
        })}
      </View>
      <View className="my-4" style={{ height: 1, backgroundColor: theme.line }} />
      <View className="flex-row items-center">
        <Goal icon="book-outline" label="Kur’an" value={day.ayahs.length} goal={progress.quranGoal} unit="ayet" onPress={() => router.navigate('/kuran')} />
        <Goal icon="tesbih" label="Zikir" value={day.zikir} goal={progress.zikirGoal} unit="zikir" onPress={() => router.navigate({ pathname: '/dualar-ramazan', params: { bolum: 'zikir' } })} />
        <Pressable onPress={() => setGoalsOpen(true)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Günlük hedefleri düzenle">
          <Icon name="options-outline" size={20} color={theme.textMuted} />
        </Pressable>
      </View>

      <BottomSheet visible={goals} title="Günlük hedefler" onClose={() => setGoalsOpen(false)}>
        <Txt variant="muted" className="mb-2">
          Kur’an (ayet)
        </Txt>
        <View className="flex-row flex-wrap gap-2">
          {QURAN_GOALS.map((g) => (
            <Chip key={g} label={`${g} ayet`} active={progress.quranGoal === g} onPress={() => setGoals({ quranGoal: g })} />
          ))}
        </View>
        <Txt variant="muted" className="mb-2 mt-5">
          Zikir
        </Txt>
        <View className="flex-row flex-wrap gap-2">
          {ZIKIR_GOALS.map((g) => (
            <Chip key={g} label={NUM.format(g)} active={progress.zikirGoal === g} onPress={() => setGoals({ zikirGoal: g })} />
          ))}
        </View>
        <Txt variant="small" className="mt-5">
          Kur’an sayfasında ayetin yanındaki “Okudum” düğmesi ve Dualar sayfasındaki zikirmatik burayı doldurur.
        </Txt>
      </BottomSheet>
    </GlassCard>
  );
}
