import { Icon } from '@/components/Icon';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { GlassButton } from '@/components/GlassButton';
import { GlassCard } from '@/components/GlassCard';
import { EzanWarning } from '@/components/home/EzanWarning';
import { HomeHero } from '@/components/home/HomeHero';
import { DailyCorner } from '@/components/home/DailyCorner';
import { TodayCard } from '@/components/home/TodayCard';
import { QuickActions } from '@/components/home/QuickActions';
import { TahaCard } from '@/components/taha/TahaCard';
import { MarkaSimge } from '@/components/taha/Marka';
import { Screen } from '@/components/Screen';
import { SettingRow } from '@/components/SettingRow';
import { Txt } from '@/components/Txt';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { TEBRIKLER } from '@/data/kartlar';
import type { HomeSectionId } from '@/services/settings';
import { useWeather } from '@/services/weatherService';
import { formatGreeting, greetingFor, specialDayFor } from '@/services/greeting';
import { useHaptics } from '@/hooks/useHaptics';
import { useNow } from '@/hooks/useNow';
import { showIpucu } from '@/services/ipucu';
import { useTheme } from '@/hooks/useTheme';
import { getCurrentAndNext, ymd } from '@/services/prayerTimeService';

const DATE_FMT = new Intl.DateTimeFormat('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

export default function HomeScreen() {
  const { settings, update } = useSettings();
  const { days, today, location, loading, error, offline, locationUnknown, refresh } = usePrayer();
  const theme = useTheme();
  const h = useHaptics();
  const lite = settings.liteMode;
  const { homeView } = settings;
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
    return specialDayFor(minute, todayDay?.hijri, tomorrowDay?.hijri, todayDay?.times.aksam);
  }, [days, minute, settings.specialDayMessages]); // eslint-disable-line react-hooks/exhaustive-deps
  const weather = useWeather(location, minute.getHours());
  const todayKey = ymd(minute);
  const goalDone = settings.microGoalDone.includes(todayKey);
  const streak = settings.microGoalDone.length;

  // Konuma dokununca yer bu sayfada yenilenir; sonuç kısa bir balonla söylenir
  const [locating, setLocating] = useState(false);
  const wasLoading = useRef(false);
  useEffect(() => {
    if (locating && wasLoading.current && !loading) {
      setLocating(false);
      if (offline) showIpucu('İnternet yok', 'Vakitler bağlanınca yenilenecek.');
      else if (locationUnknown) showIpucu('Konumun bulunamadı', 'Telefonun konumunu aç ya da Ayarlar’dan ilini seç.', 5000);
      else showIpucu(location.label, settings.manualLocation ? 'Bu ili elle seçtin. Vakitler yenilendi.' : 'Konumun ve vakitlerin güncel.');
    }
    wasLoading.current = loading;
  }, [loading, locating, offline, locationUnknown, location.label, settings.manualLocation]);
  const relocate = () => {
    if (locating) return;
    h.tap();
    setLocating(true);
    void refresh({ force: true, relocate: true });
  };

  const show = (id: HomeSectionId) => settings.homeSections.includes(id);
  const Enter = (i: number) => (lite ? undefined : FadeInDown.delay(80 * i).duration(450));

  return (
    <Screen tabFade refreshControl={<RefreshControl refreshing={loading && !locating} onRefresh={() => refresh({ force: true, relocate: true })} tintColor={theme.accent} />}>
      <View className="mb-5">
        <View className="flex-row items-center">
          <MarkaSimge size={44} />
          <View className="ml-3 flex-1">
            <Txt accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ fontSize: 21, lineHeight: 28, fontWeight: '700' }}>
              {settings.greetingEnabled ? formatGreeting(greeting, settings.userName) : 'Taha'}
            </Txt>
            <Pressable className="flex-row items-center self-start" hitSlop={8} onPress={relocate} accessibilityRole="button" accessibilityLabel={`Konum ${location.label}, yenile`}>
              {locating ? <ActivityIndicator size={14} color={theme.accent} /> : <Icon name="location-outline" size={14} color={theme.accent} />}
              <Txt variant="small" className="ml-1 shrink" numberOfLines={1}>
                {locating ? 'Konum güncelleniyor…' : location.label}
              </Txt>
            </Pressable>
          </View>
          {weather ? (
            <Pressable className="ml-2 mr-3 flex-row items-center active:opacity-70" hitSlop={10} onPress={() => showIpucu(`Hava ${weather.temp}°, ${weather.label.toLocaleLowerCase('tr-TR')}`, `${location.label} için şu anki hava`)} accessibilityRole="button" accessibilityLabel={`Hava ${weather.temp} derece, ${weather.label}`}>
              <Icon name={weather.icon} size={22} color={theme.accent} />
              <Txt className="ml-1.5 text-lg font-semibold">{weather.temp}°</Txt>
            </Pressable>
          ) : null}
          <GlassButton icon="customize" label="Görünümü özelleştir" onPress={() => router.push('/gorunum')} />
        </View>
        {homeView === 'takvim' ? null : (
          <View className="mt-4 flex-row items-center justify-between">
            <Txt variant="muted">{DATE_FMT.format(minute)}</Txt>
            {today ? (
              <Txt variant="muted" style={{ color: theme.accent }}>
                {today.hijri.day} {today.hijri.monthName} {today.hijri.year}
              </Txt>
            ) : null}
          </View>
        )}
      </View>

      {/* Uyarı ve tebrik ayrı satırlardır; aralık kabın kendisindedir, kartlar hiçbir telefonda birleşmez */}
      <View style={{ gap: 14, marginBottom: 14 }}>
        <EzanWarning />
        {special ? (
          <GlassCard highlight>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="sparkles-outline" size={22} color={theme.accent} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt className="font-semibold">{special.title}</Txt>
                <Txt variant="small" className="mt-0.5">
                  {special.message}
                </Txt>
              </View>
            </View>
            {TEBRIKLER.some((t) => t.id === special.id) ? (
              <Pressable onPress={() => router.push({ pathname: '/kart', params: { tur: special.id } })} hitSlop={8} style={{ marginTop: 10, marginLeft: 34, alignSelf: 'flex-start' }} className="active:opacity-70" accessibilityRole="button">
                <Txt variant="accent" className="font-semibold">
                  Kart hazırla ve gönder
                </Txt>
              </Pressable>
            ) : null}
          </GlassCard>
        ) : null}
      </View>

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

      {show('kisayol') ? (
        <Animated.View entering={Enter(1)} style={{ marginTop: 14 }}>
          <QuickActions hijri={today?.hijri} />
        </Animated.View>
      ) : null}

      {show('bugun') ? (
        <Animated.View entering={Enter(2)} style={{ marginTop: 14 }}>
          <TodayCard />
        </Animated.View>
      ) : null}

      {show('gunun') ? (
        <Animated.View entering={Enter(3)} style={{ marginTop: 14 }}>
          <DailyCorner date={minute} />
        </Animated.View>
      ) : null}

      {show('taha') ? <TahaCard current={current?.key} /> : null}

      {show('hedef') ? (
        <Animated.View entering={Enter(3)} style={{ marginTop: 14 }}>
          <GlassCard highlight>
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
      ) : null}

      {show('kart') ? (
        <GlassCard className="mt-4" dense>
          <SettingRow icon="image-outline" title="Kart tasarla" subtitle="Cuma, kandil ve ayet kartı hazırla, sevdiklerine gönder" onPress={() => router.push('/kart')} />
        </GlassCard>
      ) : null}

      {weather ? (
        <Txt variant="small" className="mt-6 text-center">
          Hava durumu: MET Norway (CC BY 4.0)
        </Txt>
      ) : null}
    </Screen>
  );
}
