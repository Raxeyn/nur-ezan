import { router } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { QuranNav } from '@/components/quran/QuranNav';
import { Txt } from '@/components/Txt';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { playSound, stopSound, useAudio } from '@/services/audioService';
import { progressOf, setAyahsRead, useProgress } from '@/services/dailyProgress';
import { ymd } from '@/services/prayerTimeService';
import { AYAH_COUNT, ayahAudio, ayahId, ayahText, basmalaOf, fetchMeal, getMushaf, juzOf, PAGE_COUNT, pageGroups, pageOf, pageStart, RECITER, refOf, setLastRead, setMushaf, SURAHS, surahReading, type AyahRef, type MushafState } from '@/services/quranService';
import { ayahMark } from '@/services/quranText';

interface Ink {
  bg: string;
  text: string;
  soft: string;
  accent: string;
  band: string;
  line: string;
}
const PAPER: Ink = { bg: '#FBF8EF', text: '#1B1A17', soft: '#6E675A', accent: '#1F6B52', band: '#E6EEE4', line: '#D9D2C0' };
const PAGES = Array.from({ length: PAGE_COUNT }, (_, i) => PAGE_COUNT - i);
const KEY = 'mushaf:';

const Page = memo(function Page({ page, width, ink, fontSize, selected, onSelect }: { page: number; width: number; ink: Ink; fontSize: number; selected: number | null; onSelect: (id: number) => void }) {
  const groups = useMemo(() => pageGroups(page), [page]);
  return (
    <ScrollView style={{ width }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingTop: 14, paddingBottom: 24, paddingHorizontal: 20 }} showsVerticalScrollIndicator={false}>
      {groups.map((g) => {
        const s = SURAHS[g.surah - 1];
        const basmala = g.ayahs[0] === 1 ? basmalaOf(g.surah) : null;
        return (
          <View key={g.surah}>
            {g.ayahs[0] === 1 ? (
              <View style={{ marginVertical: 10, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: ink.band, borderWidth: 1.5, borderColor: ink.accent, borderRadius: 4 }}>
                <Txt variant="small" style={{ color: ink.soft }}>
                  {s.numberOfAyahs} ayet
                </Txt>
                <Txt variant="arabic" style={{ fontSize: 23, color: ink.accent }}>
                  سورة {s.name}
                </Txt>
                <Txt variant="small" style={{ color: ink.soft }}>
                  {s.turkishName}
                </Txt>
              </View>
            ) : null}
            {basmala ? (
              <Txt variant="arabic" style={{ fontSize, textAlign: 'center', color: ink.text }}>
                {basmala}
              </Txt>
            ) : null}
            <Txt variant="arabic" style={{ fontSize, color: ink.text, textAlign: page <= 2 ? 'center' : 'justify', writingDirection: 'rtl' }}>
              {g.ayahs.map((n) => {
                const id = ayahId({ surah: g.surah, ayah: n });
                const on = selected === id;
                return (
                  <Txt key={n} variant="arabic" onPress={() => onSelect(id)} suppressHighlighting style={{ fontSize, color: on ? ink.accent : ink.text, backgroundColor: on ? ink.accent + '1F' : undefined }}>
                    {ayahText({ surah: g.surah, ayah: n })}
                    <Txt variant="arabic" style={{ fontSize, color: ink.accent }}>
                      {'\u00A0'}
                      {ayahMark(n)}{' '}
                    </Txt>
                  </Txt>
                );
              })}
            </Txt>
          </View>
        );
      })}
    </ScrollView>
  );
});

/** Mushaf: 604 sayfa, sağdan sola çevrilir. Ayete dokununca meali ve tilaveti açılır; dinlerken sayfa kendiliğinden çevrilir. */
export default function MushafScreen() {
  const theme = useTheme();
  const h = useHaptics();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const audio = useAudio();
  const [state, setState] = useState<MushafState | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [nav, setNav] = useState(false);
  const [jump, setJump] = useState(0);
  const list = useRef<FlatList<number>>(null);
  const pageRef = useRef(1);
  const readToday = progressOf(useProgress(), ymd(new Date())).ayahs;

  useEffect(() => {
    void getMushaf().then((m) => {
      pageRef.current = m.page;
      setState(m);
    });
    return () => stopSound(KEY);
  }, []);
  const patch = useCallback((p: Partial<MushafState>) => {
    setState((old) => {
      if (!old) return old;
      const next = { ...old, ...p };
      pageRef.current = next.page;
      void setMushaf(next);
      return next;
    });
  }, []);

  const goPage = useCallback(
    (page: number) => {
      if (page < 1 || page > PAGE_COUNT || page === pageRef.current) return;
      // Yandaki sayfa çevrilir; uzağa atlarken liste o sayfadan yeniden kurulur (arada boş sayfa görünmez)
      if (Math.abs(page - pageRef.current) === 1) list.current?.scrollToIndex({ index: PAGE_COUNT - page, animated: true });
      else setJump((j) => j + 1);
      patch({ page });
    },
    [patch],
  );

  const playFrom = useCallback(
    (id: number) => {
      const r = refOf(id);
      setSelected(id);
      void setLastRead(r);
      goPage(pageOf(r));
      void playSound(ayahAudio(r), { key: KEY + id, title: `${SURAHS[r.surah - 1].turkishName} ${r.ayah}`, artist: RECITER, album: 'Taha Kur’an-ı Kerim' }, (p) => {
        if (p.didJustFinish && id < AYAH_COUNT) playFrom(id + 1);
      });
    },
    [goPage],
  );
  const onSelect = useCallback(
    (id: number) => {
      h.select();
      setSelected((old) => (old === id ? null : id));
    },
    [h],
  );

  /** Sayfa tam oturunca kaydedilir (çevrilirken ara konumlar sayılmaz) */
  const onSettle = (e: { nativeEvent: { contentOffset: { x: number } } }) => {
    const at = e.nativeEvent.contentOffset.x / width;
    const page = PAGE_COUNT - Math.round(at);
    if (Math.abs(at - Math.round(at)) < 0.02 && page !== pageRef.current) patch({ page });
  };

  const ink: Ink = state?.paper === false ? { bg: theme.bg, text: theme.text, soft: theme.textMuted, accent: theme.accent, band: theme.glass, line: theme.line } : PAPER;
  if (!state) return <View style={{ flex: 1, backgroundColor: ink.bg }} />;

  const first = pageStart(state.page);
  const groups = pageGroups(state.page);
  const keys = groups.flatMap((g) => g.ayahs.map((n) => `${g.surah}:${n}`));
  const pageRead = keys.every((k) => readToday.includes(k));
  const playing = audio.key?.startsWith(KEY) && audio.status !== 'error';
  const round = { width: 42, height: 42, borderRadius: 21, alignItems: 'center' as const, justifyContent: 'center' as const };
  const tool = (icon: Parameters<typeof Icon>[0]['name'], label: string, onPress: () => void, disabled = false) => (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={4} style={{ ...round, opacity: disabled ? 0.35 : 1 }} accessibilityRole="button" accessibilityLabel={label}>
      <Icon name={icon} size={21} color={ink.accent} />
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: ink.bg }}>
      <View style={{ paddingTop: insets.top + 6, paddingHorizontal: 10, paddingBottom: 6, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: ink.line }}>
        {tool('chevron-back', 'Geri', () => (router.canGoBack() ? router.back() : router.replace('/kuran')))}
        <Pressable onPress={() => setNav(true)} className="flex-1 items-center active:opacity-70" accessibilityRole="button" accessibilityLabel="Sure, cüz ya da sayfa seç">
          <Txt className="font-semibold" numberOfLines={1} style={{ color: ink.text }}>
            {groups.map((g) => SURAHS[g.surah - 1].turkishName).join(', ')}
          </Txt>
          <Txt variant="small" style={{ color: ink.soft }}>
            {juzOf(first)}. cüz, sayfa {state.page}
          </Txt>
        </Pressable>
        {tool('search', 'Ara ve git', () => setNav(true))}
      </View>

      <FlatList
        key={jump}
        ref={list}
        testID="mushaf-sayfalar"
        data={PAGES}
        horizontal
        pagingEnabled
        keyExtractor={String}
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={PAGE_COUNT - state.page}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        initialNumToRender={1}
        maxToRenderPerBatch={2}
        windowSize={3}
        extraData={`${selected}|${state.fontSize}|${state.paper}`}
        scrollEventThrottle={32}
        onScroll={onSettle}
        onMomentumScrollEnd={onSettle}
        renderItem={({ item }) => <Page page={item} width={width} ink={ink} fontSize={state.fontSize} selected={selected} onSelect={onSelect} />}
      />

      {selected ? <AyahPanel id={selected} ink={ink} playing={audio.key === KEY + selected} maxHeight={height * 0.34} onPlay={() => (audio.key === KEY + selected ? stopSound() : playFrom(selected))} onClose={() => setSelected(null)} /> : null}

      <View style={{ paddingBottom: insets.bottom + 6, paddingTop: 6, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: ink.line }}>
        <View className="flex-row">
          {tool('remove', 'Yazıyı küçült', () => patch({ fontSize: state.fontSize - 2 }), state.fontSize <= 19)}
          {tool('add', 'Yazıyı büyüt', () => patch({ fontSize: state.fontSize + 2 }), state.fontSize >= 37)}
          {tool(state.paper ? 'moon-outline' : 'sunny-outline', state.paper ? 'Koyu görünüm' : 'Kâğıt görünümü', () => patch({ paper: !state.paper }))}
        </View>
        <Pressable
          onPress={() => {
            h.success();
            setAyahsRead(keys, !pageRead);
            if (!pageRead) void setLastRead(first);
          }}
          className="flex-row items-center rounded-full px-4 py-2.5 active:opacity-70"
          style={{ backgroundColor: ink.accent + (pageRead ? '26' : '14') }}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: pageRead }}
        >
          <Icon name={pageRead ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={ink.accent} />
          <Txt variant="small" className="ml-1.5 font-semibold" style={{ color: ink.accent }}>
            Sayfayı okudum
          </Txt>
        </Pressable>
        <Pressable onPress={() => (playing ? stopSound() : playFrom(selected && pageOf(refOf(selected)) === state.page ? selected : ayahId(first)))} style={{ ...round, backgroundColor: ink.accent }} accessibilityRole="button" accessibilityLabel={playing ? 'Tilaveti durdur' : 'Sayfayı dinle'}>
          <Icon name={playing ? 'stop' : 'play'} size={18} color={ink.bg} />
        </Pressable>
      </View>

      <QuranNav
        visible={nav}
        current={first}
        onClose={() => setNav(false)}
        onPick={(r: AyahRef) => {
          setNav(false);
          stopSound(KEY);
          goPage(pageOf(r));
          setSelected(r.ayah > 1 ? ayahId(r) : null);
        }}
      />
    </View>
  );
}

function AyahPanel({ id, ink, playing, maxHeight, onPlay, onClose }: { id: number; ink: Ink; playing: boolean; maxHeight: number; onPlay: () => void; onClose: () => void }) {
  const r = useMemo(() => refOf(id), [id]);
  const [meal, setMeal] = useState<{ surah: number; list: string[] | null; failed: boolean }>({ surah: 0, list: null, failed: false });
  useEffect(() => {
    let alive = true;
    fetchMeal(r.surah).then(
      (list) => alive && setMeal({ surah: r.surah, list, failed: false }),
      () => alive && setMeal({ surah: r.surah, list: null, failed: true }),
    );
    return () => {
      alive = false;
    };
  }, [r.surah]);
  const text = meal.surah === r.surah ? (meal.list?.[r.ayah - 1] ?? (meal.failed ? 'Meal için internet gerekiyor.' : 'Meal yükleniyor…')) : 'Meal yükleniyor…';
  return (
    <View style={{ maxHeight, borderTopWidth: 1, borderTopColor: ink.line, backgroundColor: ink.band, paddingHorizontal: 18, paddingVertical: 12 }}>
      <View className="mb-1 flex-row items-center">
        <Txt className="flex-1 font-semibold" style={{ color: ink.accent }}>
          {SURAHS[r.surah - 1].turkishName} {r.ayah}
        </Txt>
        <Pressable onPress={onPlay} hitSlop={6} style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: ink.accent }} accessibilityRole="button" accessibilityLabel={playing ? 'Durdur' : `${r.ayah}. ayetten dinle`}>
          <Icon name={playing ? 'stop' : 'play'} size={16} color={ink.bg} />
        </Pressable>
        <Pressable onPress={onClose} hitSlop={10} className="ml-3" accessibilityRole="button" accessibilityLabel="Meali kapat">
          <Icon name="close" size={22} color={ink.soft} />
        </Pressable>
      </View>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Txt className="mb-2 font-medium" style={{ color: ink.accent }}>
          {surahReading(r.surah)[r.ayah - 1]}
        </Txt>
        <Txt style={{ color: ink.text }}>{text}</Txt>
      </ScrollView>
    </View>
  );
}
