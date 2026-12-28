import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { Txt } from '@/components/Txt';
import { ELIFBA_PAGES, type ElifbaCell } from '@/data/elifba';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { playSound, stopSound } from '@/services/audioService';
import { progressOf, setAyahsRead, useProgress } from '@/services/dailyProgress';
import { ymd } from '@/services/prayerTimeService';
import { fetchAllSurahs, fetchSurah, type SurahDetail, type SurahMeta } from '@/services/quranService';

type KuranMode = 'elifba' | 'mushaf';
type PracticeStage = 'idle' | 'teacher' | 'student';

function ElifbaView() {
  const theme = useTheme();
  const h = useHaptics();
  const [pageIdx, setPageIdx] = useState(0);
  const [selected, setSelected] = useState<ElifbaCell | null>(ELIFBA_PAGES[0].cells[0]);
  const [stage, setStage] = useState<PracticeStage>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const page = ELIFBA_PAGES[pageIdx];

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      stopSound();
    };
  }, []);

  const onSelectCell = async (cell: ElifbaCell) => {
    h.tap();
    setSelected(cell);
    if (timerRef.current) clearTimeout(timerRef.current);
    setStage('teacher');

    if (cell.audioSource) {
      await playSound(cell.audioSource, {
        title: `Elif-Bâ · ${cell.okunus}`,
        artist: 'NÛR Kur’an Öğreniyorum',
        album: page.title,
      });
    }

    timerRef.current = setTimeout(() => {
      setStage('student');
    }, 1800);
  };

  return (
    <View>
      <View className="mt-4 flex-row items-center justify-between">
        <Pressable
          onPress={() => {
            h.select();
            setPageIdx((p) => Math.max(0, p - 1));
          }}
          disabled={pageIdx === 0}
          className="flex-row items-center rounded-xl px-3 py-2"
          style={{ backgroundColor: theme.fill, opacity: pageIdx === 0 ? 0.35 : 1 }}
        >
          <Ionicons name="chevron-back" size={16} color={theme.text} />
          <Txt variant="small" className="ml-1">Önceki</Txt>
        </Pressable>

        <View className="items-center">
          <Txt className="font-semibold">{page.title}</Txt>
          <Txt variant="small">Sayfa {page.page} / {ELIFBA_PAGES.length}</Txt>
        </View>

        <Pressable
          onPress={() => {
            h.select();
            setPageIdx((p) => Math.min(ELIFBA_PAGES.length - 1, p + 1));
          }}
          disabled={pageIdx === ELIFBA_PAGES.length - 1}
          className="flex-row items-center rounded-xl px-3 py-2"
          style={{ backgroundColor: theme.fill, opacity: pageIdx === ELIFBA_PAGES.length - 1 ? 0.35 : 1 }}
        >
          <Txt variant="small" className="mr-1">Sonraki</Txt>
          <Ionicons name="chevron-forward" size={16} color={theme.text} />
        </Pressable>
      </View>

      <Txt variant="small" className="mt-2 text-center">
        {page.subtitle}
      </Txt>

      <View
        className="mt-3 rounded-2xl p-3"
        style={{ backgroundColor: '#F3E7CE', borderWidth: 2, borderColor: '#8B734B' }}
      >
        <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
          {page.cells.map((cell) => {
            const isSel = selected?.id === cell.id;
            return (
              <Pressable
                key={cell.id}
                onPress={() => void onSelectCell(cell)}
                className="items-center justify-center rounded-xl"
                style={{
                  width: '30.5%',
                  paddingVertical: 12,
                  backgroundColor: isSel ? '#FDE68A' : '#FAF3E3',
                  borderWidth: isSel ? 2 : 1,
                  borderColor: isSel ? '#B45309' : '#CBB68E',
                }}
              >
                <Txt style={{ color: '#991B1B', fontSize: 26, fontWeight: '700', lineHeight: 38 }}>
                  {cell.arabic}
                </Txt>
                <Txt style={{ color: '#451A03', fontSize: 11, fontWeight: '600', marginTop: 2 }}>
                  {cell.okunus}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </View>

      {selected ? (
        <GlassCard className="mt-4" highlight>
          <View className="flex-row items-center justify-between">
            <Txt variant="accent">SEÇİLİ HARF / KELİME BİLGİSİ</Txt>
            <Pressable onPress={() => void onSelectCell(selected)} hitSlop={8}>
              <Ionicons name="refresh-circle-outline" size={22} color={theme.accent} />
            </Pressable>
          </View>

          {stage !== 'idle' ? (
            <View
              className="mt-2 rounded-xl px-3 py-2"
              style={{ backgroundColor: stage === 'teacher' ? theme.accent + '28' : 'rgba(74, 222, 128, 0.16)' }}
            >
              <Txt className="text-xs font-semibold" style={{ color: stage === 'teacher' ? theme.accentSoft : '#4ADE80' }}>
                {stage === 'teacher'
                  ? `📖 Okunuşu: “${selected.okunus}”`
                  : `🗣️ Şimdi Sen Tekrar Et: “${selected.okunus}”`}
              </Txt>
            </View>
          ) : null}

          <View className="mt-3 flex-row items-center justify-between">
            <Txt variant="arabic" style={{ fontSize: 38, lineHeight: 54 }}>
              {selected.arabic}
            </Txt>
            <View className="ml-4 flex-1">
              <Txt className="text-xl font-bold">{selected.okunus}</Txt>
              <Txt variant="small" style={{ color: theme.accentSoft }}>
                Kural / Mahreç: {selected.kural}
              </Txt>
            </View>
          </View>

          <Txt variant="muted" className="mt-2">
            {selected.bilgi}
          </Txt>
        </GlassCard>
      ) : null}
    </View>
  );
}

function MushafView() {
  const theme = useTheme();
  const h = useHaptics();
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [query, setQuery] = useState('');
  const [surahNum, setSurahNum] = useState(1);
  const [surah, setSurah] = useState<SurahDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [audioError, setAudioError] = useState(false);
  const readToday = progressOf(useProgress(), ymd(new Date())).ayahs;

  useEffect(() => {
    void fetchAllSurahs().then(setSurahs);
  }, []);

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        s.turkishName.toLocaleLowerCase('tr-TR').includes(q) ||
        s.englishName.toLocaleLowerCase('tr-TR').includes(q) ||
        String(s.number) === q,
    );
  }, [surahs, query]);

  const loadSurah = (num: number) => {
    setLoading(true);
    setError(false);
    stopSound();
    setPlayingKey(null);
    setAudioError(false);
    fetchSurah(num)
      .then(setSurah)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSurah(surahNum);
    return () => stopSound();
  }, [surahNum]);

  const playAyahAt = (idx: number, detail: SurahDetail, continuous: boolean) => {
    const a = detail.ayahs[idx];
    if (!a || !a.audioUrl) {
      setPlayingKey(null);
      return;
    }
    setAudioError(false);
    setPlayingKey(`ayah-${a.numberInSurah}`);
    void playSound(
      a.audioUrl,
      {
        title: `${detail.meta.turkishName} · ${a.numberInSurah}. Ayet`,
        artist: 'Mişari Râşid el-Afâsî',
        album: 'NÛR Kur’an-ı Kerim',
      },
      (progress) => {
        if (progress.didJustFinish && continuous) {
          const nextIdx = idx + 1;
          if (nextIdx < detail.ayahs.length) playAyahAt(nextIdx, detail, true);
          else setPlayingKey(null);
        } else if (progress.didJustFinish && !continuous) {
          setPlayingKey(null);
        }
      },
    ).then((res) => {
      if (!res.ok) {
        setPlayingKey(null);
        setAudioError(true);
      }
    });
  };

  const togglePlay = async (key: string, url: string, title: string, ayahIdx?: number) => {
    h.select();
    if (playingKey === key || (key === 'full' && playingKey !== null)) {
      stopSound();
      setPlayingKey(null);
      return;
    }
    if (key === 'full' && surah) {
      playAyahAt(0, surah, true);
      return;
    }
    if (typeof ayahIdx === 'number' && surah) {
      playAyahAt(ayahIdx, surah, false);
      return;
    }
    setAudioError(false);
    const res = await playSound(url || null, {
      title,
      artist: 'Mişari Râşid el-Afâsî',
      album: 'NÛR Kur’an-ı Kerim',
    });
    if (res.ok) setPlayingKey(key);
    else {
      setPlayingKey(null);
      setAudioError(true);
    }
  };

  return (
    <View className="mt-4">
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="114 Sûreden ara (ör. Yasin, Bakara, 112)…"
        placeholderTextColor={theme.textMuted}
        className="mb-3 rounded-2xl px-4 py-2.5 text-sm"
        style={{ color: theme.text, backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder }}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {filteredSurahs.map((s) => {
          const active = s.number === surahNum;
          return (
            <Pressable
              key={s.number}
              onPress={() => {
                h.select();
                setSurahNum(s.number);
              }}
              className="rounded-2xl px-4 py-2.5"
              style={{
                backgroundColor: active ? theme.accent : theme.fill,
                borderWidth: 1,
                borderColor: active ? theme.accent : theme.glassBorder,
              }}
            >
              <Txt className="font-semibold" style={{ color: active ? theme.onAccent : theme.text }}>
                {s.number}. {s.turkishName}
              </Txt>
              {s.numberOfAyahs > 0 ? (
                <Txt variant="small" style={{ color: active ? theme.onAccent : theme.textMuted }}>
                  {s.numberOfAyahs} ayet
                </Txt>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>

      {loading ? (
        <GlassCard className="mt-4 items-center py-8">
          <ActivityIndicator color={theme.accent} />
          <Txt variant="muted" className="mt-3">Sure yükleniyor…</Txt>
        </GlassCard>
      ) : error || !surah ? (
        <GlassCard className="mt-4 items-center py-6">
          <Txt variant="muted">Sure yüklenemedi. İnternet bağlantınızı kontrol edin.</Txt>
          <Button className="mt-3" variant="ghost" label="Tekrar dene" onPress={() => loadSurah(surahNum)} />
        </GlassCard>
      ) : (
        <View className="mt-4">
          <GlassCard highlight>
            <Txt variant="h2" className="text-center">{surah.meta.turkishName} Sûresi</Txt>
            <Txt variant="arabic" className="mt-1 text-center text-2xl">{surah.meta.name}</Txt>
            <Txt variant="small" className="mt-1 text-center">
              Diyanet İşleri Meali · Hafız Mişari el-Afasi tilaveti
            </Txt>
            <Button
              className="mt-3"
              icon={playingKey !== null ? 'stop' : 'play'}
              label={playingKey !== null ? 'Tilaveti Durdur' : 'Sûreyi Baştan Sona Dinle (Takip Modu)'}
              onPress={() => void togglePlay('full', surah.fullAudioUrl, `${surah.meta.turkishName} Sûresi`)}
            />
            {audioError ? (
              <Txt variant="small" className="mt-2 text-center" style={{ color: '#F87171' }}>
                Ses akışı başlatılamadı; internet bağlantınızı kontrol edin.
              </Txt>
            ) : null}
          </GlassCard>

          {/* Mushaf Sayfası Görünümü (Elif-Bâ gibi sayfa tarzı + okunan ayeti vurgular) */}
          <View
            className="mt-4 rounded-2xl p-4"
            style={{ backgroundColor: '#F3E7CE', borderWidth: 2, borderColor: '#8B734B' }}
          >
            <Txt style={{ color: '#451A03', fontSize: 12, fontWeight: '700', textAlign: 'center', marginBottom: 10 }}>
              MUSHAF SAYFASI · DOKUNUP DİNLEYİN
            </Txt>
            <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6 }}>
              {surah.ayahs.map((a, idx) => {
                const key = `ayah-${a.numberInSurah}`;
                const isPlaying = playingKey === key;
                return (
                  <Pressable
                    key={a.numberInSurah}
                    onPress={() => void togglePlay(key, a.audioUrl, `${surah.meta.turkishName} · ${a.numberInSurah}. Ayet`, idx)}
                    className="rounded-xl px-2.5 py-1.5"
                    style={{
                      backgroundColor: isPlaying ? '#FDE68A' : 'transparent',
                      borderWidth: isPlaying ? 1.5 : 0,
                      borderColor: '#B45309',
                    }}
                  >
                    <Txt style={{ color: isPlaying ? '#991B1B' : '#1C1917', fontSize: 22, lineHeight: 38, textAlign: 'right' }}>
                      {a.arabic} <Txt style={{ color: '#B45309', fontSize: 15 }}>﴿{a.numberInSurah}﴾</Txt>
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {surah.ayahs.map((a, idx) => {
            const key = `ayah-${a.numberInSurah}`;
            const isPlaying = playingKey === key;
            const readKey = `${surah.meta.number}:${a.numberInSurah}`;
            const isRead = readToday.includes(readKey);
            return (
              <GlassCard key={a.numberInSurah} className="mt-3" highlight={isPlaying}>
                <View className="flex-row items-center justify-between">
                  <View className="rounded-full px-2.5 py-0.5" style={{ backgroundColor: theme.accent + '28' }}>
                    <Txt variant="accent">{a.numberInSurah}. Ayet</Txt>
                  </View>
                  <Pressable
                    onPress={() => {
                      h.select();
                      setAyahsRead([readKey], !isRead);
                    }}
                    hitSlop={8}
                    className="ml-auto mr-4 flex-row items-center"
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isRead }}
                    accessibilityLabel={`${a.numberInSurah}. ayeti okudum`}
                  >
                    <Ionicons name={isRead ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={isRead ? theme.accent : theme.textMuted} />
                    <Txt variant="small" className="ml-1.5" style={{ color: isRead ? theme.accent : theme.textMuted }}>
                      Okudum
                    </Txt>
                  </Pressable>
                  <Pressable
                    onPress={() => void togglePlay(key, a.audioUrl, `${surah.meta.turkishName} · ${a.numberInSurah}. Ayet`, idx)}
                    hitSlop={10}
                  >
                    <Ionicons name={isPlaying ? 'stop-circle' : 'play-circle'} size={28} color={theme.accent} />
                  </Pressable>
                </View>
                <Txt
                  variant="arabic"
                  className="mt-3 text-2xl"
                  style={{ lineHeight: 42, color: isPlaying ? theme.accent : theme.text }}
                >
                  {a.arabic}
                </Txt>
                <Txt variant="muted" className="mt-2">
                  {a.turkish}
                </Txt>
              </GlassCard>
            );
          })}
        </View>
      )}
    </View>
  );
}

export default function KuranScreen() {
  const [mode, setMode] = useState<KuranMode>('mushaf');

  return (
    <Screen>
      <Txt variant="title">Kur’an-ı Kerim</Txt>
      <Txt variant="muted" className="mb-4 mt-1">
        114 Sûre (Diyanet Meali + Sesli Tilavet) ve adım adım Elif-Bâ.
      </Txt>

      <Segmented<KuranMode>
        options={[
          { id: 'mushaf', label: 'Kur’an-ı Kerim' },
          { id: 'elifba', label: 'Elif-Bâ (Öğren)' },
        ]}
        value={mode}
        onChange={setMode}
      />

      {mode === 'mushaf' ? <MushafView /> : <ElifbaView />}
    </Screen>
  );
}
