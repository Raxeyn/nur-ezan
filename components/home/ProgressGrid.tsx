import { Icon, type IconName } from '@/components/Icon';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { BottomSheet } from '@/components/BottomSheet';
import { Chip } from '@/components/Chip';
import { Txt } from '@/components/Txt';
import { useTracker } from '@/context/TrackerContext';
import { useTheme } from '@/hooks/useTheme';
import { nextMilestone, progressOf, QURAN_GOALS, setGoals, useProgress, ZIKIR_GOALS } from '@/services/dailyProgress';
import { prayedCount, streakOf } from '@/services/prayerTracker';

const NUM = new Intl.NumberFormat('tr-TR');

function Tile({ icon, title, value, goal, unit, note, onPress }: { icon: IconName; title: string; value: number; goal: number; unit: string; note: string; onPress: () => void }) {
  const theme = useTheme();
  const ratio = Math.min(1, goal > 0 ? value / goal : 0);
  return (
    <Pressable
      onPress={onPress}
      className="active:opacity-80"
      style={{ flexBasis: '47%', flexGrow: 1, borderRadius: 20, padding: 14, backgroundColor: theme.glass, borderWidth: 1, borderColor: theme.glassBorder }}
      accessibilityRole="button"
      accessibilityLabel={`${title}: ${value} / ${goal} ${unit}. ${note}`}
    >
      <View className="flex-row items-center">
        <Icon name={ratio >= 1 ? 'checkmark-circle' : icon} size={18} color={theme.accent} />
        <Txt variant="muted" className="ml-2 flex-1" numberOfLines={1}>
          {title}
        </Txt>
      </View>
      <View className="mt-2 flex-row items-baseline">
        <Txt style={{ fontSize: 24, lineHeight: 30, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{NUM.format(value)}</Txt>
        <Txt variant="small" className="ml-1 flex-1" numberOfLines={1}>
          / {NUM.format(goal)} {unit}
        </Txt>
      </View>
      <View className="mt-2.5 overflow-hidden" style={{ height: 5, borderRadius: 3, backgroundColor: theme.fillStrong }}>
        <View style={{ height: '100%', borderRadius: 3, width: `${ratio * 100}%`, backgroundColor: theme.accent }} />
      </View>
      <Txt variant="small" className="mt-2" numberOfLines={1}>
        {note}
      </Txt>
    </Pressable>
  );
}

/** Günlük ilerleme: namaz, Kur'an, zikir ve seri — tamamı cihazdaki gerçek kayıtlardan. */
export function ProgressGrid({ date }: { date: string }) {
  const theme = useTheme();
  const { tracker } = useTracker();
  const progress = useProgress();
  const [goals, setGoalsOpen] = useState(false);
  const day = progressOf(progress, date);
  const prayed = prayedCount(tracker.days[date]);
  const streak = streakOf(tracker, date);
  const milestone = nextMilestone(streak);
  const left = (n: number, goal: number, unit: string) => (n >= goal ? 'Bugünkü hedef tamam' : `${NUM.format(goal - n)} ${unit} kaldı`);

  return (
    <View>
      <View className="mb-3 flex-row items-center justify-between">
        <Txt variant="h2">Bugünkü ilerlemen</Txt>
        <Pressable onPress={() => setGoalsOpen(true)} hitSlop={12} className="flex-row items-center" accessibilityRole="button">
          <Icon name="options-outline" size={16} color={theme.accent} />
          <Txt variant="accent" className="ml-1.5">
            Hedefler
          </Txt>
        </Pressable>
      </View>
      <View className="flex-row flex-wrap" style={{ gap: 10 }}>
        <Tile icon="checkmark-done-outline" title="Namaz" value={prayed} goal={5} unit="vakit" note={left(prayed, 5, 'vakit')} onPress={() => router.navigate('/takip')} />
        <Tile icon="book-outline" title="Kur’an" value={day.ayahs.length} goal={progress.quranGoal} unit="ayet" note={left(day.ayahs.length, progress.quranGoal, 'ayet')} onPress={() => router.navigate('/kuran')} />
        <Tile icon="tespih" title="Zikir" value={day.zikir} goal={progress.zikirGoal} unit="zikir" note={left(day.zikir, progress.zikirGoal, 'zikir')} onPress={() => router.navigate({ pathname: '/dualar-ramazan', params: { bolum: 'zikir' } })} />
        <Tile icon="flame-outline" title="Seri" value={streak} goal={milestone} unit="gün" note={streak > 0 ? 'Beş vakit, aralıksız' : 'Beş vakti tamamla'} onPress={() => router.navigate('/takip')} />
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
    </View>
  );
}
