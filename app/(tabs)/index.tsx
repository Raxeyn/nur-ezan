import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { CountdownRing } from '@/components/CountdownRing';
import { GlassCard } from '@/components/GlassCard';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { PRAYER_ICONS, PRAYER_LABELS, PRAYER_ORDER } from '@/constants/prayers';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { ayetOfDay } from '@/data/ayetler';
import { useHaptics } from '@/hooks/useHaptics';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { getCurrentAndNext, ymd } from '@/services/prayerTimeService';

const DATE_FMT = new Intl.DateTimeFormat('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

export default function HomeScreen() {
  const { settings, update } = useSettings();
  const { days, today, location, loading, error, offline, refresh } = usePrayer();
  const theme = useTheme();
  const h = useHaptics();
  const lite = settings.liteMode;
  const minute = useNow(30000);
  const [tick, setTick] = useState(0);
  const onTick = useCallback(() => setTick((t) => t + 1), []);

  const { current, next } = useMemo(
    () => getCurrentAndNext(days, new Date()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [days, minute, tick],
  );
  const ayet = useMemo(() => ayetOfDay(minute), [minute.toDateString()]); // eslint-disable-line react-hooks/exhaustive-deps
  const todayKey = ymd(minute);
  const goalDone = settings.microGoalDone.includes(todayKey);
  const streak = settings.microGoalDone.length;

  const Enter = (i: number) => (lite ? undefined : FadeInDown.delay(80 * i).duration(450));

  return (
    <Screen refreshControl={<RefreshControl refreshing={loading} onRefresh={() => refresh({ force: true, relocate: true })} tintColor={theme.accent} />}>
      {/* Başlık */}
      <View className="mb-4 flex-row items-start justify-between">
        <View className="flex-1">
          <Txt variant="title" style={{ color: theme.accent, letterSpacing: 2 }}>
            {settings.appName}
          </Txt>
          <Pressable className="mt-1 flex-row items-center" onPress={() => refresh({ force: true, relocate: true })}>
            <Ionicons name="location-outline" size={14} color={theme.textMuted} />
            <Txt variant="muted" className="ml-1">
              {location.label}
            </Txt>
          </Pressable>
        </View>
        <View className="items-end">
          <Txt variant="small" className="capitalize">
            {DATE_FMT.format(minute)}
          </Txt>
          {today ? (
            <Txt variant="accent" className="mt-0.5">
              {today.hijri.day} {today.hijri.monthName} {today.hijri.year}
            </Txt>
          ) : null}
        </View>
      </View>

      {offline ? (
        <View className="mb-3 flex-row items-center self-start rounded-full px-3 py-1" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
          <Ionicons name="cloud-offline-outline" size={13} color={theme.textMuted} />
          <Txt variant="small" className="ml-1.5">
            Çevrimdışı – kayıtlı vakitler gösteriliyor
          </Txt>
        </View>
      ) : null}

      {error && days.length === 0 ? (
        <GlassCard className="mb-4">
          <Txt>{error}</Txt>
          <Button className="mt-3" label="Tekrar dene" icon="refresh" onPress={() => refresh({ force: true, relocate: true })} />
        </GlassCard>
      ) : null}

      {/* Geri sayım */}
      <Animated.View entering={Enter(0)} className="my-2 items-center">
        <CountdownRing current={current} next={next} lite={lite} onTick={onTick} />
      </Animated.View>

      {/* Günlük vakitler */}
      <Animated.View entering={Enter(1)}>
        <GlassCard className="mt-4">
          {PRAYER_ORDER.map((key, i) => {
            const isCurrent = current?.key === key && current.day.date === todayKey;
            const isNext = next?.key === key && next.day.date === todayKey;
            return (
              <View
                key={key}
                className="flex-row items-center rounded-2xl px-3 py-2.5"
                style={{
                  backgroundColor: isCurrent ? theme.accent + '26' : 'transparent',
                  borderTopWidth: i === 0 || isCurrent ? 0 : 1,
                  borderTopColor: 'rgba(255,255,255,0.05)',
                }}
              >
                <Ionicons name={PRAYER_ICONS[key] as keyof typeof Ionicons.glyphMap} size={18} color={isCurrent || isNext ? theme.accent : theme.textMuted} />
                <Txt className="ml-3 flex-1 text-base" style={{ fontWeight: isCurrent ? '700' : '500' }}>
                  {PRAYER_LABELS[key]}
                </Txt>
                {isNext ? (
                  <Txt variant="small" className="mr-2" style={{ color: theme.accent }}>
                    sıradaki
                  </Txt>
                ) : null}
                <Txt className="text-base" style={{ fontVariant: ['tabular-nums'], fontWeight: isCurrent ? '700' : '500', color: isCurrent ? theme.accent : theme.text }}>
                  {today?.times[key] ?? '--:--'}
                </Txt>
              </View>
            );
          })}
        </GlassCard>
      </Animated.View>

      {/* Mikro-hedef */}
      <Animated.View entering={Enter(2)}>
        <GlassCard className="mt-4" highlight>
          <View className="flex-row items-center">
            <Txt className="text-2xl">🌙</Txt>
            <View className="ml-3 flex-1">
              <Txt variant="accent">BUGÜNÜN MİKRO-HEDEFİ</Txt>
              <Txt className="mt-0.5 text-base font-semibold">Bugün sadece 3 rekat akşam farzını dene.</Txt>
            </View>
          </View>
          <Txt variant="muted" className="mt-2">
            Bilmemek ayıp değil; her şey bir adımla başlar. Benimle Kıl seni adım adım, sesli ve titreşimli yönlendirir.
          </Txt>
          <View className="mt-3 flex-row gap-2">
            <Button className="flex-1" label="Benimle kıl" icon="play" onPress={() => router.push({ pathname: '/benimle-kil', params: { plan: 'aksam' } })} />
            <Button
              className="flex-1"
              variant="ghost"
              icon={goalDone ? 'checkmark-circle' : 'checkmark-circle-outline'}
              label={goalDone ? 'Elhamdülillah' : 'Kıldım'}
              onPress={() => {
                if (goalDone) return;
                h.success();
                update({ microGoalDone: [...settings.microGoalDone, todayKey].slice(-365) });
              }}
            />
          </View>
          {streak > 0 ? (
            <Txt variant="small" className="mt-2">
              Şimdiye kadar {streak} gün hedefini tamamladın. 🤍
            </Txt>
          ) : null}
        </GlassCard>
      </Animated.View>

      {/* Günün ayeti */}
      <Animated.View entering={Enter(3)}>
        <GlassCard className="mt-4">
          <Txt variant="accent">GÜNÜN AYETİ</Txt>
          <Txt variant="arabic" className="mt-3">
            {ayet.arabic}
          </Txt>
          <Txt className="mt-2 text-base italic">“{ayet.meaning}”</Txt>
          <Txt variant="small" className="mt-1">
            {ayet.ref}
          </Txt>
        </GlassCard>
      </Animated.View>
    </Screen>
  );
}
