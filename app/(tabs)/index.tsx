import { APP_NAME } from '@/constants/app';
import { Icon } from '@/components/Icon';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { HomeHero } from '@/components/home/HomeHero';
import { ProgressGrid } from '@/components/home/ProgressGrid';
import { QuickActions } from '@/components/home/QuickActions';
import { SpiritualCard } from '@/components/home/SpiritualCard';
import { EsmaCard } from '@/components/esma/EsmaCard';
import { TahaCard } from '@/components/taha/TahaCard';
import { MarkaSimge } from '@/components/taha/Marka';
import { Screen } from '@/components/Screen';
import { SettingRow } from '@/components/SettingRow';
import { TrackerCard } from '@/components/TrackerCard';
import { Txt } from '@/components/Txt';
import { DEFAULT_HOME_VIEW, FREE_HOME_VIEWS } from '@/constants/homeViews';
import { usePremium } from '@/context/PremiumContext';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { ayetOfDay } from '@/data/ayetler';
import { TEBRIKLER } from '@/data/kartlar';
import { duaOfDay } from '@/data/dualar';
import { hadisOfDay } from '@/data/hadisler';
import { useWeather } from '@/services/weatherService';
import { formatGreeting, greetingFor, specialDayFor } from '@/services/greeting';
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
  const { can } = usePremium();
  // Premium biterse ana ekran ücretsiz görünüme döner; seçim saklı kalır
  const homeView = can('gorunum') || FREE_HOME_VIEWS.includes(settings.homeView) ? settings.homeView : DEFAULT_HOME_VIEW;
  const { width } = useWindowDimensions();
  const minute = useNow(30000);
  const [tick, setTick] = useState(0);
  const onTick = useCallback(() => setTick((t) => t + 1), []);

  const { current, next } = useMemo(
    () => getCurrentAndNext(days, new Date()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [days, minute, tick],
  );
  const greeting = useMemo(() => greetingFor(minute), [minute.getHours()]); // eslint-disable-line react-hooks/exhaustive-deps
  const special = useMemo(() => {
    if (!settings.specialDayMessages) return null;
    const todayDay = days.find((d) => d.date === ymd(minute));
    const tomorrow = new Date(minute.getFullYear(), minute.getMonth(), minute.getDate() + 1);
    const tomorrowDay = days.find((d) => d.date === ymd(tomorrow));
    return specialDayFor(minute, todayDay?.hijri, tomorrowDay?.hijri);
  }, [days, minute.toDateString(), settings.specialDayMessages]); // eslint-disable-line react-hooks/exhaustive-deps
  const ayet = useMemo(() => ayetOfDay(minute), [minute.toDateString()]); // eslint-disable-line react-hooks/exhaustive-deps
  const dua = duaOfDay(minute);
  const hadis = hadisOfDay(minute);
  const weather = useWeather(location, minute.getHours());
  const todayKey = ymd(minute);
  const goalDone = settings.microGoalDone.includes(todayKey);
  const streak = settings.microGoalDone.length;

  const Enter = (i: number) => (lite ? undefined : FadeInDown.delay(80 * i).duration(450));

  return (
    <Screen tabFade refreshControl={<RefreshControl refreshing={loading} onRefresh={() => refresh({ force: true, relocate: true })} tintColor={theme.accent} />}>
      {/* Karşılama ve marka */}
      <View className="mb-5">
        <View className="flex-row items-center">
          <MarkaSimge size={38} />
          <Txt className="ml-2.5" numberOfLines={1} style={{ flexShrink: 1, fontSize: 26, lineHeight: 34, fontWeight: '800', letterSpacing: 0.5, color: theme.accent }}>
            {APP_NAME}
          </Txt>
          {weather ? (
            <View className="ml-3 flex-row items-center" accessible accessibilityLabel={`Hava ${weather.temp} derece, ${weather.label}`}>
              <Icon name={weather.icon} size={18} color={theme.textMuted} />
              <Txt className="ml-1.5 text-base font-semibold">{weather.temp}°</Txt>
              <Txt variant="small" className="ml-1.5">
                {weather.label}
              </Txt>
            </View>
          ) : null}
          <Pressable
            onPress={() => router.push('/ana-ekran-gorunumu')}
            hitSlop={8}
            className="ml-auto items-center justify-center active:opacity-70"
            style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder }}
            accessibilityRole="button"
            accessibilityLabel="Ana ekran görünümünü değiştir"
          >
            <Icon name="grid-outline" size={18} color={theme.accent} />
          </Pressable>
        </View>
        {settings.greetingEnabled ? (
          <>
            <Txt accessibilityRole="header" className="mt-3" style={{ fontSize: 22, lineHeight: 30, fontWeight: '700' }}>
              {formatGreeting(greeting, settings.userName)}
            </Txt>
            <Txt variant="muted" className="mt-0.5">
              {greeting.sub}
            </Txt>
          </>
        ) : null}
        <View className="mt-3 flex-row flex-wrap items-center" style={{ columnGap: 14, rowGap: 6 }}>
          <Pressable className="flex-row items-center" hitSlop={8} onPress={() => refresh({ force: true, relocate: true })} accessibilityRole="button" accessibilityLabel={`Konum ${location.label}, yenile`}>
            <Icon name="location-outline" size={14} color={theme.accent} />
            <Txt variant="small" className="ml-1" numberOfLines={1} style={{ color: theme.text }}>
              {location.label}
            </Txt>
          </Pressable>
          {homeView === 'takvim' ? null : <Txt variant="small">{DATE_FMT.format(minute)}</Txt>}
          {today && homeView !== 'takvim' ? (
            <Txt variant="small" style={{ color: theme.accent }}>
              {today.hijri.day} {today.hijri.monthName} {today.hijri.year}
            </Txt>
          ) : null}
        </View>
      </View>

      {special ? (
        <Animated.View entering={Enter(0)} style={{ marginBottom: 16 }}>
          <GlassCard highlight>
            <View className="flex-row items-center">
              <Icon name="sparkles-outline" size={24} color={theme.accent} />
              <View className="ml-3 flex-1">
                <Txt className="font-semibold">{special.title}</Txt>
                <Txt variant="muted" className="mt-1">
                  {special.message}
                </Txt>
              </View>
            </View>
            {TEBRIKLER.some((t) => t.id === special.id) ? <Button className="mt-3" variant="ghost" icon="paper-plane-outline" label="Kart hazırla ve gönder" onPress={() => router.push({ pathname: '/kart', params: { tur: special.id } })} /> : null}
          </GlassCard>
        </Animated.View>
      ) : null}

      {offline ? (
        <View className="mb-3 flex-row items-center self-start rounded-full px-3 py-1" style={{ backgroundColor: theme.fill }}>
          <Icon name="cloud-offline-outline" size={13} color={theme.textMuted} />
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

      {/* Seçili görünüm: geri sayım ve günün vakitleri */}
      <Animated.View entering={Enter(0)} style={{ marginTop: 4, zIndex: 1 }}>
        <HomeHero view={homeView} width={width - 36} today={today} current={current} next={next} lite={lite} onTick={onTick} />
      </Animated.View>

      <Animated.View entering={Enter(2)} style={{ marginTop: 16 }}>
        <QuickActions hijri={today?.hijri} />
        <TahaCard current={current?.key} />
        <EsmaCard />
      </Animated.View>

      {/* Günlük ilerleme */}
      <Animated.View entering={Enter(3)} style={{ marginTop: 28 }}>
        <ProgressGrid date={todayKey} />
        <TrackerCard />
      </Animated.View>

      {/* Mikro-hedef */}
      <Animated.View entering={Enter(2)}>
        <GlassCard className="mt-4" highlight>
          <View className="flex-row items-center">
            <View className="h-11 w-11 items-center justify-center rounded-2xl" style={{ backgroundColor: theme.accent + '24' }}>
              <Icon name="moon-star" size={22} color={theme.accent} />
            </View>
            <View className="ml-3 flex-1">
              <Txt variant="accent">Bugünün küçük hedefi</Txt>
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
              Şimdiye kadar {streak} gün hedefini tamamladın.
            </Txt>
          ) : null}
        </GlassCard>
      </Animated.View>

      {/* Manevî içerik */}
      <Animated.View entering={Enter(4)} style={{ marginTop: 28 }}>
        <Txt variant="h2">Günün manevî köşesi</Txt>
        <SpiritualCard icon="book-outline" title="Günün Ayeti" arabic={ayet.arabic} meaning={ayet.meaning} source={ayet.ref} />
        <SpiritualCard icon="heart-outline" title="Günün Duası" arabic={dua.arabic} meaning={dua.anlam} source={`${dua.baslik} · ${dua.kaynak ?? 'Kaynak belirtilmemiş'}`} />
        <SpiritualCard icon="chatbubble-ellipses-outline" title="Günün Hadisi" arabic={hadis.arabic} meaning={hadis.meaning} source={hadis.ref} />
      </Animated.View>

      <GlassCard className="mt-4" dense>
        <SettingRow icon="image-outline" title="Kart tasarla" subtitle="Cuma, kandil ve ayet kartı hazırla, sevdiklerine gönder" onPress={() => router.push('/kart')} />
      </GlassCard>

      {weather ? (
        <Txt variant="small" className="mt-6 text-center">
          Hava durumu: MET Norway (CC BY 4.0)
        </Txt>
      ) : null}
    </Screen>
  );
}
