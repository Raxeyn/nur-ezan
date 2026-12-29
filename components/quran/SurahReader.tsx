import { router, useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { FlatList, Linking, Pressable, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { AppBackground } from '@/components/AppBackground';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { Icon, type IconName } from '@/components/Icon';
import { PlayButton } from '@/components/PlayButton';
import { StatusBarFade, usePagePadding } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { StateView } from '@/components/StateView';
import { Txt } from '@/components/Txt';
import { useSettings } from '@/context/SettingsContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { playSound, stopSound, useAudio } from '@/services/audioService';
import { progressOf, setAyahsRead, useProgress } from '@/services/dailyProgress';
import { ymd } from '@/services/prayerTimeService';
import { ayahAudio, basmalaOf, basmalaReading, fetchMeal, getLastRead, getMushaf, juzOf, pageOf, RECITER, setLastRead, SURAHS, surahReading, surahText, type AyahRef, type LastRead } from '@/services/quranService';
import { ayahMark } from '@/services/quranText';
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
/** Birleşik görünümde bir karttaki ayet sayısı */
const JOINED = 7;

/** Listenin bir satırı: bir surenin from–to ayetleri */
interface Row {
  surah: number;
  from: number;
  to: number;
}
const rowsOf = (surah: number, size: number): Row[] => {
  const total = SURAHS[surah - 1].numberOfAyahs;
  return Array.from({ length: Math.ceil(total / size) }, (_, i) => ({ surah, from: i * size + 1, to: Math.min(total, (i + 1) * size) }));
};
const range = (r: Row) => Array.from({ length: r.to - r.from + 1 }, (_, i) => r.from + i);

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

const JoinedCard = memo(function JoinedCard({ row, title, arabicOnly, showMeal, playingN, read, onPlay, onRead }: { row: Row; /** Önceki sureden sonra gelen surenin ilk kartı */ title: boolean; arabicOnly: boolean; showMeal: boolean; playingN: number | null; read: boolean; onPlay: (surah: number, n: number) => void; onRead: (row: Row, read: boolean) => void }) {
  const theme = useTheme();
  const { surah } = row;
  const list = range(row);
  const wantMeal = showMeal && !arabicOnly;
  const [meal, setMeal] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!wantMeal) return;
    let alive = true;
    fetchMeal(surah).then(
      (l) => alive && (setMeal(l), setFailed(false)),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [surah, wantMeal]);
  const basmala = basmalaOf(surah);
  return (
    <View>
      {title ? (
        <View className="mt-8 items-center">
          <Txt className="text-2xl font-bold" accessibilityRole="header">
            {SURAHS[surah - 1].turkishName} sûresi
          </Txt>
          <Txt variant="small">
            {surah}. sûre, {SURAHS[surah - 1].numberOfAyahs} ayet
          </Txt>
          {basmala ? (
            <Txt variant="arabic" className="mt-3" style={{ fontSize: 24, textAlign: 'center' }}>
              {basmala}
            </Txt>
          ) : null}
          {basmala && !arabicOnly ? (
            <Txt className="text-center font-medium" style={{ color: theme.accent }}>
              {basmalaReading()}
            </Txt>
          ) : null}
        </View>
      ) : null}
      <GlassCard className="mt-3">
        <Txt variant="arabic" style={{ fontSize: 26, textAlign: 'center' }}>
          {list.map((n) => (
            <Txt key={n} variant="arabic" onPress={() => onPlay(surah, n)} suppressHighlighting style={{ fontSize: 26, color: playingN === n ? theme.accent : theme.text }}>
              {surahText(surah)[n - 1]}
              <Txt variant="arabic" style={{ fontSize: 26, color: theme.accent }}>
                {'\u00A0'}
                {ayahMark(n)}{' '}
              </Txt>
            </Txt>
          ))}
        </Txt>
        {arabicOnly ? null : (
          <View className="mt-2 pt-4" style={{ borderTopWidth: 1, borderTopColor: theme.fillStrong }}>
            <Txt className="text-center font-medium" style={{ color: theme.accent, lineHeight: 27 }}>
              {list.map((n) => `${n}-\u00A0${surahReading(surah)[n - 1]}.`).join(' ')}
            </Txt>
          </View>
        )}
        {wantMeal && (meal || failed) ? (
          <Txt className="mt-4">{meal ? list.map((n) => `${n}-\u00A0${meal[n - 1]}`).join(' ') : 'Meal için internet gerekiyor.'}</Txt>
        ) : null}
        <Pressable onPress={() => onRead(row, !read)} hitSlop={6} className="mt-2 h-10 flex-row items-center self-center" accessibilityRole="checkbox" accessibilityState={{ checked: read }}>
          <Icon name={read ? 'checkmark-circle' : 'ellipse-outline'} color={read ? theme.accent : theme.textMuted} />
          <Txt variant="small" className="ml-1.5" style={{ color: read ? theme.accent : theme.textMuted }}>
            {row.from === row.to ? `${row.from}. ayeti okudum` : `${row.from}–${row.to}. ayetleri okudum`}
          </Txt>
        </Pressable>
      </GlassCard>
    </View>
  );
});

/** Görünüm seçeneği: dokununca açılıp kapanan düğme */
function Toggle({ icon, label, on, onPress }: { icon: IconName; label: string; on: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} className="min-h-[46px] flex-1 flex-row items-center justify-center rounded-2xl px-2 active:opacity-70" style={{ backgroundColor: on ? theme.accent + '26' : theme.fill, borderWidth: 1, borderColor: on ? theme.accent : theme.glassBorder }} accessibilityRole="switch" accessibilityState={{ checked: on }}>
      <Icon name={icon} size={17} color={on ? theme.accent : theme.textMuted} />
      <Txt className="ml-2 shrink text-sm font-semibold" style={{ color: on ? theme.accent : theme.text }}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** Sure okuma: mealli ayet kartları ya da kesintisiz metin, ayet ayet takipli tilavet, okundu işareti. */
export function SurahReader({ header }: { header: ReactElement }) {
  const theme = useTheme();
  const h = useHaptics();
  const padding = usePagePadding();
  const audio = useAudio();
  const { settings, update } = useSettings();
  const joined = settings.quranJoined;
  const showMeal = !settings.quranHideMeal;
  const [number, setNumber] = useState<number | null>(null);
  const [meal, setMeal] = useState<{ surah: number; list: string[] | null; failed: boolean }>({ surah: 0, list: null, failed: false });
  const [scrolled, setScrolled] = useState(false);
  const [nav, setNav] = useState(false);
  const [view, setView] = useState<View_>('meal');
  const [last, setLast] = useState<LastRead | null>(null);
  const [mushafPage, setMushafPage] = useState(1);
  /** Aramadan ya da cüzden seçilen ayet: sure açılınca oraya kaydırılır */
  const [target, setTarget] = useState<AyahRef | null>(null);
  const list = useRef<FlatList<Row>>(null);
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
    const tr = showMeal && meal.surah === number ? meal.list : null;
    const reading = surahReading(number);
    return surahText(number).map((arabic, i) => ({ n: i + 1, arabic, reading: reading[i], turkish: tr?.[i] ?? '' }));
  }, [number, meal, showMeal]);

  const keyOf = (n: number) => `kuran:${surah?.meta.number}:${n}`;
  const playing = useMemo((): AyahRef | null => {
    if (!audio.key?.startsWith('kuran:') || audio.status === 'error') return null;
    const [, s, a] = audio.key.split(':').map(Number);
    return { surah: s, ayah: a };
  }, [audio.key, audio.status]);
  const playingN = playing && playing.surah === number ? playing.ayah : null;

  const remember = useCallback((v: LastRead) => {
    setLast(v);
    void setLastRead(v);
  }, []);

  /** next: ayet bitince sıradakine geç; birleşik görünümde sure bitince sonraki sureyle sürer */
  const playFrom = useCallback(
    (ref: AyahRef, next: boolean) => {
      const meta = SURAHS[ref.surah - 1];
      remember(ref);
      void playSound(ayahAudio(ref), { key: `kuran:${ref.surah}:${ref.ayah}`, title: `${meta.turkishName} · ${ref.ayah}. ayet`, artist: RECITER, album: 'Taha Kur’an-ı Kerim' }, (p) => {
        if (!p.didJustFinish || !next) return;
        if (ref.ayah < meta.numberOfAyahs) playFrom({ surah: ref.surah, ayah: ref.ayah + 1 }, true);
        else if (joined && ref.surah < SURAHS.length) playFrom({ surah: ref.surah + 1, ayah: 1 }, true);
      });
    },
    [remember, joined],
  );

  const playingKey = playing ? `${playing.surah}:${playing.ayah}` : null;
  const onPlayAt = useCallback(
    (s: number, n: number) => {
      h.select();
      if (playingKey === `${s}:${n}`) stopSound();
      else playFrom({ surah: s, ayah: n }, false);
    },
    [h, playFrom, playingKey],
  );
  const onPlay = useCallback((n: number) => number && onPlayAt(number, n), [number, onPlayAt]);
  const onReadRow = useCallback(
    (row: Row, read: boolean) => {
      h.select();
      setAyahsRead(range(row).map((n) => `${row.surah}:${n}`), read);
      if (read) remember({ surah: row.surah, ayah: row.to });
    },
    [h, remember],
  );
  const onRead = useCallback((n: number, read: boolean) => number && onReadRow({ surah: number, from: n, to: n }, read), [number, onReadRow]);

  /** Satırlar: ayet kartları, Arapça metin grupları ya da birleşik görünümde seçili sureden sona kadar bütün sureler */
  const rows = useMemo((): Row[] => {
    if (!number) return [];
    if (joined) return SURAHS.slice(number - 1).flatMap((s) => rowsOf(s.number, JOINED));
    return rowsOf(number, view === 'meal' ? 1 : PAGE);
  }, [number, view, joined]);

  const scrollTo = useCallback(
    (r: AyahRef) => {
      const index = rows.findIndex((x) => x.surah === r.surah && r.ayah >= x.from && r.ayah <= x.to);
      if (index >= 0) list.current?.scrollToIndex({ index, viewPosition: joined ? 0.1 : 0.25, animated: true });
    },
    [rows, joined],
  );

  // Tilavet ilerledikçe okunan ayeti görünür tut (birleşik kartta yalnızca kart değişince kaydırılır)
  const playingRow = playing ? rows.find((x) => x.surah === playing.surah && playing.ayah >= x.from && playing.ayah <= x.to) : undefined;
  useEffect(() => {
    if (playingRow) scrollTo({ surah: playingRow.surah, ayah: playingRow.from });
  }, [playingRow, scrollTo]);

  useEffect(() => {
    if (!target || target.surah !== number) return;
    const t = setTimeout(() => {
      scrollTo(target);
      setTarget(null);
    }, 350);
    return () => clearTimeout(t);
  }, [target, number, scrollTo]);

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
                { id: 'meal', label: 'Okunuşlu' },
                { id: 'metin', label: 'Yalnızca Arapça' },
              ]}
              value={view}
              onChange={setView}
            />
          </View>
          <View className="mt-3 flex-row" style={{ gap: 10 }}>
            {view === 'meal' ? (
              <Toggle
                icon={showMeal ? 'eye-off-outline' : 'eye-outline'}
                label={showMeal ? 'Anlamları gizle' : 'Anlamları göster'}
                on={!showMeal}
                onPress={() => {
                  h.select();
                  update({ quranHideMeal: showMeal });
                }}
              />
            ) : null}
            <Toggle
              icon="layers-outline"
              label="Sûreleri birleştir"
              on={joined}
              onPress={() => {
                h.select();
                update({ quranJoined: !joined });
              }}
            />
          </View>
          <View className="mt-3 flex-row gap-2">
            <Button className="flex-1" icon={playing ? 'stop' : 'play'} label={playing ? 'Durdur' : 'Baştan dinle'} onPress={() => (playing ? stopSound() : playFrom({ surah: surah.meta.number, ayah: 1 }, true))} />
            {last && last.surah === surah.meta.number && last.ayah > 1 ? <Button className="flex-1" variant="ghost" icon="bookmark-outline" label={`${last.ayah}. ayetten`} onPress={() => scrollTo(last)} /> : null}
          </View>
          {audio.status === 'error' && audio.key?.startsWith('kuran:') ? (
            <Txt variant="small" className="mt-2 text-center" style={{ color: theme.danger }}>
              Ses açılamadı. İnternet bağlantını kontrol et.
            </Txt>
          ) : null}
          {view === 'meal' && showMeal && meal.failed ? (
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
      {joined ? null : <Button
        icon={allRead ? 'checkmark-circle' : 'checkmark'}
        variant={allRead ? 'ghost' : 'primary'}
        disabled={allRead}
        label={allRead ? 'Sure bugün okundu' : 'Sureyi okudum'}
        onPress={() => {
          h.success();
          setAyahsRead(ayahs.map((a) => `${surah.meta.number}:${a.n}`), true);
        }}
      />}
      {!joined && surah.meta.number < 114 ? <Button variant="ghost" icon="chevron-forward" label={`Sonraki: ${SURAHS[surah.meta.number].turkishName}`} onPress={() => goTo(surah.meta.number + 1)} /> : null}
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
        key={`${view}:${joined}`}
        ref={list}
        {...common}
        data={rows}
        keyExtractor={(r) => `${r.surah}:${r.from}`}
        renderItem={({ item: r }) => {
          const isRead = (n: number) => readToday.includes(`${r.surah}:${n}`);
          if (joined) {
            const n = playing && playing.surah === r.surah && playing.ayah >= r.from && playing.ayah <= r.to ? playing.ayah : null;
            return <JoinedCard row={r} title={r.from === 1 && r.surah !== number} arabicOnly={view === 'metin'} showMeal={showMeal} playingN={n} read={range(r).every(isRead)} onPlay={onPlayAt} onRead={onReadRow} />;
          }
          const group = ayahs.slice(r.from - 1, r.to);
          return view === 'meal' ? (
            <AyahCard ayah={group[0]} audioKey={keyOf(r.from)} playing={playingN === r.from} read={isRead(r.from)} onPlay={onPlay} onRead={onRead} />
          ) : (
            <Txt variant="arabic" className="mt-1" style={{ fontSize: 27 }}>
              {group.map((a) => (
                <Txt key={a.n} variant="arabic" onPress={() => onPlay(a.n)} style={{ fontSize: 27, color: playingN === a.n ? theme.accent : theme.text }}>
                  {a.arabic} <Txt style={{ fontSize: 16, color: theme.accent }}>﴿{a.n}﴾</Txt>{' '}
                </Txt>
              ))}
            </Txt>
          );
        }}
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
