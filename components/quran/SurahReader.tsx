import { router, useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { FlatList, Linking, Pressable, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { AppBackground } from '@/components/AppBackground';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { Icon } from '@/components/Icon';
import { PlayButton } from '@/components/PlayButton';
import { StatusBarFade, usePagePadding } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { StateView } from '@/components/StateView';
import { Txt } from '@/components/Txt';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { playSound, stopSound, useAudio } from '@/services/audioService';
import { progressOf, setAyahsRead, useProgress } from '@/services/dailyProgress';
import { ymd } from '@/services/prayerTimeService';
import { ayahAudio, basmalaOf, basmalaReading, fetchMeal, getLastRead, getMushaf, juzOf, pageOf, RECITER, setLastRead, SURAHS, surahReading, surahText, type AyahRef, type LastRead } from '@/services/quranService';
import { QuranNav } from './QuranNav';

type View_ = 'meal' | 'metin';
interface Ayah {
  n: number;
  arabic: string;
  /** Türkçe harflerle okunuş */
  reading: string;
  /** Meal */
  turkish: string;
}
/** Metin görünümünde bir satır grubundaki ayet sayısı (uzun surelerde yalnızca görünen kısım çizilir) */
const PAGE = 6;

const AyahCard = memo(function AyahCard({ ayah, playing, read, audioKey, onPlay, onRead }: { ayah: Ayah; playing: boolean; read: boolean; audioKey: string; onPlay: (n: number) => void; onRead: (n: number, read: boolean) => void }) {
  const theme = useTheme();
  return (
    <GlassCard className="mt-3" highlight={playing}>
      <View className="flex-row items-center">
        <Txt variant="accent" className="flex-1">
          {ayah.n}. ayet
        </Txt>
        <Pressable onPress={() => onRead(ayah.n, !read)} hitSlop={8} className="mr-4 h-10 flex-row items-center" accessibilityRole="checkbox" accessibilityState={{ checked: read }} accessibilityLabel={`${ayah.n}. ayeti okudum`}>
          <Icon name={read ? 'checkmark-circle' : 'ellipse-outline'} color={read ? theme.accent : theme.textMuted} />
          <Txt variant="small" className="ml-1.5" style={{ color: read ? theme.accent : theme.textMuted }}>
            Okudum
          </Txt>
        </Pressable>
        <PlayButton audioKey={audioKey} label={`${ayah.n}. ayet`} onPress={() => onPlay(ayah.n)} />
      </View>
      <Txt variant="arabic" className="mt-2" style={{ fontSize: 25, color: playing ? theme.accent : theme.text }}>
        {ayah.arabic}
      </Txt>
      <Txt className="mt-1 font-medium" style={{ color: theme.accent }} accessibilityLabel={`Okunuşu: ${ayah.reading}`}>
        {ayah.reading}
      </Txt>
      {ayah.turkish ? <Txt className="mt-3">{ayah.turkish}</Txt> : null}
    </GlassCard>
  );
});

/** Sure okuma: mealli ayet kartları ya da kesintisiz metin, ayet ayet takipli tilavet, okundu işareti. */
export function SurahReader({ header }: { header: ReactElement }) {
  const theme = useTheme();
  const h = useHaptics();
  const padding = usePagePadding();
  const audio = useAudio();
  const [number, setNumber] = useState<number | null>(null);
  const [meal, setMeal] = useState<{ surah: number; list: string[] | null; failed: boolean }>({ surah: 0, list: null, failed: false });
  const [scrolled, setScrolled] = useState(false);
  const [nav, setNav] = useState(false);
  const [view, setView] = useState<View_>('meal');
  const [last, setLast] = useState<LastRead | null>(null);
  const [mushafPage, setMushafPage] = useState(1);
  /** Aramadan ya da cüzden seçilen ayet: sure açılınca oraya kaydırılır */
  const [target, setTarget] = useState<AyahRef | null>(null);
  const list = useRef<FlatList<Ayah[]>>(null);
  const readToday = progressOf(useProgress(), ymd(new Date())).ayahs;

  useEffect(() => {
    void getLastRead().then((l) => {
      setLast(l);
      setNumber(l?.surah ?? 1);
    });
  }, []);
  useFocusEffect(
    useCallback(() => {
      void getMushaf().then((m) => setMushafPage(m.page));
    }, []),
  );

  // Arapça metin telefonda hazırdır; meal ilk açılışta indirilir, sonra saklanır
  const loadMeal = useCallback((n: number) => {
    setMeal({ surah: n, list: null, failed: false });
    fetchMeal(n).then(
      (l) => setMeal((m) => (m.surah === n ? { surah: n, list: l, failed: false } : m)),
      () => setMeal((m) => (m.surah === n ? { surah: n, list: null, failed: true } : m)),
    );
  }, []);
  useEffect(() => {
    if (number) loadMeal(number);
  }, [number, loadMeal]);

  const surah = useMemo(() => (number ? { meta: SURAHS[number - 1] } : null), [number]);
  const basmala = number ? basmalaOf(number) : null;
  const ayahs = useMemo((): Ayah[] => {
    if (!number) return [];
    const tr = meal.surah === number ? meal.list : null;
    const reading = surahReading(number);
    return surahText(number).map((arabic, i) => ({ n: i + 1, arabic, reading: reading[i], turkish: tr?.[i] ?? '' }));
  }, [number, meal]);

  const keyOf = (n: number) => `kuran:${surah?.meta.number}:${n}`;
  const playingN = audio.key?.startsWith(`kuran:${surah?.meta.number}:`) && audio.status !== 'error' ? Number(audio.key.split(':')[2]) : null;

  const remember = useCallback(
    (n: number) => {
      if (!surah) return;
      const v = { surah: surah.meta.number, ayah: n };
      setLast(v);
      void setLastRead(v);
    },
    [surah],
  );

  const playFrom = useCallback(
    (n: number, continuous: boolean) => {
      const a = ayahs[n - 1];
      if (!surah || !a) return;
      remember(n);
      void playSound(
        ayahAudio({ surah: surah.meta.number, ayah: n }),
        { key: `kuran:${surah.meta.number}:${n}`, title: `${surah.meta.turkishName} · ${n}. ayet`, artist: RECITER, album: 'NÛR Kur’an-ı Kerim' },
        (p) => {
          if (p.didJustFinish && continuous && n < ayahs.length) playFrom(n + 1, true);
        },
      );
    },
    [ayahs, surah, remember],
  );

  const onPlay = useCallback(
    (n: number) => {
      h.select();
      if (playingN === n) stopSound();
      else playFrom(n, false);
    },
    [h, playFrom, playingN],
  );
  const onRead = useCallback(
    (n: number, read: boolean) => {
      h.select();
      if (surah) setAyahsRead([`${surah.meta.number}:${n}`], read);
      if (read) remember(n);
    },
    [h, surah, remember],
  );

  const scrollTo = useCallback((n: number, v: View_) => {
    const index = v === 'meal' ? n - 1 : Math.floor((n - 1) / PAGE);
    list.current?.scrollToIndex({ index, viewPosition: 0.25, animated: true });
  }, []);

  // Tilavet ilerledikçe okunan ayeti görünür tut
  useEffect(() => {
    if (playingN) scrollTo(playingN, view);
  }, [playingN, view, scrollTo]);

  /** Satırlar: mealli görünümde tek ayet, mushafta PAGE ayetlik grup */
  const rows = useMemo(() => {
    const size = view === 'meal' ? 1 : PAGE;
    return Array.from({ length: Math.ceil(ayahs.length / size) }, (_, i) => ayahs.slice(i * size, (i + 1) * size));
  }, [ayahs, view]);
  useEffect(() => {
    if (!target || target.surah !== number) return;
    const t = setTimeout(() => {
      scrollTo(target.ayah, view);
      setTarget(null);
    }, 350);
    return () => clearTimeout(t);
  }, [target, number, view, scrollTo]);

  const meta = surah?.meta;
  const goTo = (n: number) => {
    h.select();
    stopSound('kuran:');
    setNumber(n);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  };

  const top = (
    <View>
      {header}
      <View className="mt-4 flex-row" style={{ gap: 10 }}>
        <Pressable onPress={() => setNav(true)} className="flex-1 flex-row items-center rounded-2xl px-4 py-3 active:opacity-70" style={{ backgroundColor: theme.glass, borderWidth: 1, borderColor: theme.glassBorder }} accessibilityRole="button" accessibilityLabel={`Sure, cüz ya da ayet seç, seçili: ${meta?.turkishName ?? ''}`}>
          <View className="flex-1">
            <Txt className="text-lg font-bold" numberOfLines={1}>
              {meta ? `${meta.number}. ${meta.turkishName}` : '…'}
            </Txt>
            {meta ? (
              <Txt variant="small">
                {meta.numberOfAyahs} ayet, {juzOf({ surah: meta.number, ayah: 1 })}. cüz, sayfa {pageOf({ surah: meta.number, ayah: 1 })}
              </Txt>
            ) : null}
          </View>
          <Icon name="search" color={theme.accent} />
        </Pressable>
      </View>
      <Pressable onPress={() => router.push('/mushaf')} testID="mushaf-ac" className="mt-3 flex-row items-center rounded-2xl px-4 py-3 active:opacity-70" style={{ backgroundColor: theme.accent + '1F', borderWidth: 1, borderColor: theme.accent + '55' }} accessibilityRole="button">
        <Icon name="book-outline" color={theme.accent} />
        <View className="ml-3 flex-1">
          <Txt className="font-semibold">Mushaf’tan oku</Txt>
          <Txt variant="small">{mushafPage > 1 ? `${mushafPage}. sayfada kaldın` : 'Sayfa sayfa, 604 sayfa'}</Txt>
        </View>
        <Icon name="chevron-forward" color={theme.accent} />
      </Pressable>
      {surah ? (
        <>
          <View className="mt-3">
            <Segmented<View_>
              options={[
                { id: 'meal', label: 'Mealli' },
                { id: 'metin', label: 'Yalnızca Arapça' },
              ]}
              value={view}
              onChange={setView}
            />
          </View>
          <View className="mt-3 flex-row gap-2">
            <Button className="flex-1" icon={playingN ? 'stop' : 'play'} label={playingN ? 'Durdur' : 'Baştan dinle'} onPress={() => (playingN ? stopSound() : playFrom(1, true))} />
            {last && last.surah === surah.meta.number && last.ayah > 1 ? <Button className="flex-1" variant="ghost" icon="bookmark-outline" label={`${last.ayah}. ayetten`} onPress={() => scrollTo(last.ayah, view)} /> : null}
          </View>
          {audio.status === 'error' && audio.key?.startsWith('kuran:') ? (
            <Txt variant="small" className="mt-2 text-center" style={{ color: theme.danger }}>
              Ses açılamadı. İnternet bağlantını kontrol et.
            </Txt>
          ) : null}
          {view === 'meal' && meal.failed ? (
            <Pressable onPress={() => loadMeal(surah.meta.number)} className="mt-3" accessibilityRole="button">
              <Txt variant="small" className="text-center" style={{ color: theme.accent }}>
                Meal için internet gerekiyor. Yeniden denemek için dokun.
              </Txt>
            </Pressable>
          ) : null}
          {basmala ? (
            <Txt variant="arabic" className="mt-5" style={{ fontSize: 24, textAlign: 'center' }}>
              {basmala}
            </Txt>
          ) : null}
          {basmala && view === 'meal' ? (
            <Txt className="text-center font-medium" style={{ color: theme.accent }}>
              {basmalaReading()}
            </Txt>
          ) : null}
        </>
      ) : (
        <StateView kind="loading" title="Sure açılıyor" />
      )}
    </View>
  );

  const allRead = !!surah && ayahs.length > 0 && ayahs.every((a) => readToday.includes(`${surah.meta.number}:${a.n}`));
  const footer = surah ? (
    <View className="mt-5" style={{ gap: 10 }}>
      <Button
        icon={allRead ? 'checkmark-circle' : 'checkmark'}
        variant={allRead ? 'ghost' : 'primary'}
        disabled={allRead}
        label={allRead ? 'Sure bugün okundu' : 'Sureyi okudum'}
        onPress={() => {
          h.success();
          setAyahsRead(ayahs.map((a) => `${surah.meta.number}:${a.n}`), true);
        }}
      />
      {surah.meta.number < 114 ? <Button variant="ghost" icon="chevron-forward" label={`Sonraki: ${SURAHS[surah.meta.number].turkishName}`} onPress={() => goTo(surah.meta.number + 1)} /> : null}
      <Pressable onPress={() => void Linking.openURL('https://tanzil.net')} className="py-2" accessibilityRole="link">
        <Txt variant="small" className="text-center">
          Kur’an metni: Tanzil Project, tanzil.net. Okunuş bu metinden otomatik çıkarıldı; doğru telaffuz için tilaveti dinle. Meal: Diyanet İşleri. Tilavet: {RECITER}, Islamic Network.
        </Txt>
      </Pressable>
    </View>
  ) : undefined;

  const common = {
    contentContainerStyle: padding,
    showsVerticalScrollIndicator: false,
    scrollEventThrottle: 64,
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => setScrolled(e.nativeEvent.contentOffset.y > 10),
    ListHeaderComponent: top,
    ListFooterComponent: footer,
    initialNumToRender: 6,
    maxToRenderPerBatch: 8,
    windowSize: 9,
    onScrollToIndexFailed: ({ index, averageItemLength }: { index: number; averageItemLength: number }) => {
      // Satır henüz ölçülmedi: yaklaşık konuma git, çizilince tam yerine otur
      list.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
      setTimeout(() => list.current?.scrollToIndex({ index, viewPosition: 0.25, animated: true }), 250);
    },
  };

  return (
    <AppBackground>
      <FlatList
        key={view}
        ref={list}
        {...common}
        data={rows}
        keyExtractor={(row) => String(row[0].n)}
        renderItem={({ item: row }) =>
          view === 'meal' ? (
            <AyahCard ayah={row[0]} audioKey={keyOf(row[0].n)} playing={playingN === row[0].n} read={readToday.includes(`${surah?.meta.number}:${row[0].n}`)} onPlay={onPlay} onRead={onRead} />
          ) : (
            <Txt variant="arabic" className="mt-1" style={{ fontSize: 27 }}>
              {row.map((a) => (
                <Txt key={a.n} variant="arabic" onPress={() => onPlay(a.n)} style={{ fontSize: 27, color: playingN === a.n ? theme.accent : theme.text }}>
                  {a.arabic} <Txt style={{ fontSize: 16, color: theme.accent }}>﴿{a.n}﴾</Txt>{' '}
                </Txt>
              ))}
            </Txt>
          )
        }
      />
      {scrolled ? <StatusBarFade /> : null}
      <QuranNav
        visible={nav}
        current={{ surah: number ?? 1, ayah: playingN ?? 1 }}
        onClose={() => setNav(false)}
        onPick={(r) => {
          setNav(false);
          if (r.surah !== number) goTo(r.surah);
          if (r.ayah > 1 || r.surah === number) setTarget(r);
        }}
      />
    </AppBackground>
  );
}
