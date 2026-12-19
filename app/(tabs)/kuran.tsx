import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { Txt } from '@/components/Txt';
import { ELIFBA_PAGES, type ElifbaCell } from '@/data/elifba';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { playSound, stopSound } from '@/services/audioService';
import { fetchSurah, POPULAR_SURAHS, type SurahDetail } from '@/services/quranService';

type KuranMode = 'elifba' | 'mushaf';
type PracticeStage = 'idle' | 'teacher' | 'student';

function ElifbaView() {
  const theme = useTheme();
  const h = useHaptics();
  const [pageIdx, setPageIdx] = useState(0);
  const [selected, setSelected] = useState<ElifbaCell | null>(ELIFBA_PAGES[0].cells[0]);
  const [stage, setStage] = useState<PracticeStage>('idle');
  const [audioMissing, setAudioMissing] = useState(false);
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

    const res = await playSound(cell.audioSource ?? null);
    setAudioMissing(!res.ok && res.reason === 'missing');

    timerRef.current = setTimeout(() => {
      setStage('student');
    }, 1800);
  };

  return (
    <View>
      {/* Sayfa Geçişi */}
      <View className="mt-4 flex-row items-center justify-between">
        <Pressable
          onPress={() => {
            h.select();
            setPageIdx((p) => Math.max(0, p - 1));
          }}
          disabled={pageIdx === 0}
          className="flex-row items-center rounded-xl px-3 py-2"
          style={{ backgroundColor: 'rgba(255,255,255,0.08)', opacity: pageIdx === 0 ? 0.35 : 1 }}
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
          style={{ backgroundColor: 'rgba(255,255,255,0.08)', opacity: pageIdx === ELIFBA_PAGES.length - 1 ? 0.35 : 1 }}
        >
          <Txt variant="small" className="mr-1">Sonraki</Txt>
          <Ionicons name="chevron-forward" size={16} color={theme.text} />
        </Pressable>
      </View>

      <Txt variant="small" className="mt-2 text-center">
        {page.subtitle}
      </Txt>

      {/* 5. Görseldeki Gibi Klasik Elif-Bâ Sayfa Izgarası (Sağdan Sola) */}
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

      {/* Hoca Söyler -> Sen Tekrar Et + Detaylı Bilgi Kartı */}
      {selected ? (
        <GlassCard className="mt-4" highlight>
          <View className="flex-row items-center justify-between">
            <Txt variant="accent">SEÇİLİ HARF / KELİME BİLGİSİ</Txt>
            <Pressable onPress={() => void onSelectCell(selected)} hitSlop={8}>
              <Ionicons name="volume-high-outline" size={22} color={theme.accent} />
            </Pressable>
          </View>

          {stage !== 'idle' ? (
            <View
              className="mt-2 rounded-xl px-3 py-2"
              style={{ backgroundColor: stage === 'teacher' ? theme.accent + '28' : 'rgba(74, 222, 128, 0.16)' }}
            >
              <Txt className="text-xs font-semibold" style={{ color: stage === 'teacher' ? theme.accentSoft : '#4ADE80' }}>
                {stage === 'teacher'
                  ? `🎧 Hoca Okuyor: “${selected.okunus}”`
                  : `🗣️ Şimdi Sen Tekrar Et: “${selected.okunus}”`}
              </Txt>
              {audioMissing ? (
                <Txt variant="small" className="mt-0.5">
                  Ses dosyası bekleniyor (gerçek MP3 eklendiğinde otomatik okunur)
                </Txt>
              ) : null}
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
  const [surahNum, setSurahNum] = useState(1);
  const [surah, setSurah] = useState<SurahDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [playingAyah, setPlayingAyah] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(false);
    stopSound();
    setPlayingAyah(null);

    fetchSurah(surahNum)
      .then((d) => {
        if (alive) setSurah(d);
      })
      .catch(() => {
        if (alive) setError(true);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
      stopSound();
    };
  }, [surahNum]);

  const togglePlay = async (ayahNum: number, url: string) => {
    if (playingAyah === ayahNum) {
      stopSound();
      setPlayingAyah(null);
      return;
    }
    const res = await playSound(url || null, {
      title: `${surah?.meta.turkishName ?? 'Kur’an'} · ${ayahNum}. Ayet`,
      artist: 'Mişari Râşid el-Afâsî',
      album: 'NÛR Kur’an-ı Kerim',
    });
    if (res.ok) setPlayingAyah(ayahNum);
  };

  return (
    <View className="mt-4">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {POPULAR_SURAHS.map((s) => {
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
                backgroundColor: active ? theme.accent : 'rgba(255,255,255,0.06)',
                borderWidth: 1,
                borderColor: active ? theme.accent : theme.glassBorder,
              }}
            >
              <Txt className="font-semibold" style={{ color: active ? '#1A1206' : theme.text }}>
                {s.number}. {s.turkishName}
              </Txt>
              <Txt variant="small" style={{ color: active ? '#1A1206' : theme.textMuted }}>
                {s.numberOfAyahs} ayet
              </Txt>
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
          <Button className="mt-3" variant="ghost" label="Tekrar dene" onPress={() => setSurahNum((n) => n)} />
        </GlassCard>
      ) : (
        <View className="mt-4">
          <GlassCard highlight>
            <Txt variant="h2" className="text-center">{surah.meta.turkishName} Sûresi</Txt>
            <Txt variant="arabic" className="mt-1 text-center text-2xl">{surah.meta.name}</Txt>
            <Txt variant="small" className="mt-1 text-center">
              Diyanet İşleri Meali · Hafız Mişari el-Afasi tilaveti
            </Txt>
          </GlassCard>

          {surah.ayahs.map((a) => {
            const isPlaying = playingAyah === a.numberInSurah;
            return (
              <GlassCard key={a.numberInSurah} className="mt-3">
                <View className="flex-row items-center justify-between">
                  <View className="rounded-full px-2.5 py-0.5" style={{ backgroundColor: theme.accent + '28' }}>
                    <Txt variant="accent">{a.numberInSurah}. Ayet</Txt>
                  </View>
                  <Pressable onPress={() => void togglePlay(a.numberInSurah, a.audioUrl)} hitSlop={10}>
                    <Ionicons name={isPlaying ? 'stop-circle' : 'play-circle'} size={28} color={theme.accent} />
                  </Pressable>
                </View>
                <Txt variant="arabic" className="mt-3 text-2xl" style={{ lineHeight: 42 }}>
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
  const [mode, setMode] = useState<KuranMode>('elifba');

  return (
    <Screen>
      <Txt variant="title">Kur’an Öğreniyorum</Txt>
      <Txt variant="muted" className="mb-4 mt-1">
        Adım adım Elif-Bâ çalışın veya Kur’an-ı Kerim okuyup dinleyin.
      </Txt>

      <Segmented<KuranMode>
        options={[
          { id: 'elifba', label: 'Elif-Bâ (Öğren)' },
          { id: 'mushaf', label: 'Kur’an-ı Kerim' },
        ]}
        value={mode}
        onChange={setMode}
      />

      {mode === 'elifba' ? <ElifbaView /> : <MushafView />}
    </Screen>
  );
}
