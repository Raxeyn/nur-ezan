import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { GlassCard } from '@/components/GlassCard';
import { Icon } from '@/components/Icon';
import { PlayButton } from '@/components/PlayButton';
import { SubScreen } from '@/components/SubScreen';
import { TahaMark } from '@/components/taha/TahaMark';
import { Txt } from '@/components/Txt';
import { PRAYER_ICONS, PRAYER_LABELS } from '@/constants/prayers';
import { usePrayer } from '@/context/PrayerContext';
import { ayahRange, TAHA, TAHA_STOPS, tahaStop, type TahaStop } from '@/data/taha';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { playSound, stopSound, useAudio } from '@/services/audioService';
import { getCurrentAndNext } from '@/services/prayerTimeService';
import { ayahAudio, fetchMeal, RECITER, surahReading, surahText } from '@/services/quranService';

/** Tâhâ sayfası: adın kaynağı ve günün altı vaktine sûreden birer durak. */
export default function TahaScreen() {
  const theme = useTheme();
  const { days } = usePrayer();
  const minute = useNow(30000);
  const now = useMemo(() => tahaStop(getCurrentAndNext(days, minute).current?.key).key, [days, minute]);
  const audio = useAudio();
  const [meal, setMeal] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);

  const loadMeal = useCallback(() => {
    setFailed(false);
    fetchMeal(TAHA).then(setMeal, () => setFailed(true));
  }, []);
  useEffect(() => loadMeal(), [loadMeal]);
  // Sayfadan çıkınca bu sayfanın tilaveti durur
  useEffect(() => () => stopSound('taha:'), []);

  const play = (stop: TahaStop, i = 0) => {
    const key = `taha:${stop.key}`;
    const ayah = stop.ayahs[i];
    void playSound(ayahAudio({ surah: TAHA, ayah }), { key, title: `Tâhâ ${ayah}`, artist: RECITER, album: 'Taha Kur’an-ı Kerim' }, (p) => {
      if (p.didJustFinish && i + 1 < stop.ayahs.length) play(stop, i + 1);
    });
  };

  return (
    <SubScreen back="Geri" title="Tâhâ" subtitle="Günün altı vaktine sûreden altı durak">
      <LinearGradient colors={['#15122F', '#2B1C4C', '#5A3148']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ marginTop: 16, borderRadius: 28, paddingVertical: 26, paddingHorizontal: 20, alignItems: 'center' }}>
        <TahaMark size={190} ink="#FFF0D2" />
        <Txt className="mt-4 text-center" style={{ color: '#FFF6E2' }}>
          Uygulama adını Kur’an’ın 20. sûresinden alır. Sûre, adını ilk ayetindeki iki harften alır: tâ ve hâ.
        </Txt>
        <Txt className="mt-2 text-center text-sm" style={{ color: '#E6D7D6' }}>
          Simgedeki alev, sûrede anlatılan ateştir: Hz. Mûsâ onu uzaktan görür, yanına varınca Tuvâ vadisinde kendisine seslenilir (10–14. ayetler).
        </Txt>
      </LinearGradient>

      <View className="mt-5">
        {TAHA_STOPS.map((s, i) => {
          const on = s.key === now;
          return (
            <View key={s.key} className="flex-row">
              {/* Vakitleri birbirine bağlayan yol */}
              <View className="items-center" style={{ width: 40 }}>
                <View style={{ width: 2, height: 18, backgroundColor: i === 0 ? 'transparent' : theme.fillStrong }} />
                <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? theme.accent : theme.fill, borderWidth: 1, borderColor: on ? theme.accent : theme.glassBorder }}>
                  <Icon name={PRAYER_ICONS[s.key]} size={17} color={on ? theme.onAccent : theme.textMuted} />
                </View>
                <View style={{ width: 2, flex: 1, backgroundColor: i === TAHA_STOPS.length - 1 ? 'transparent' : theme.fillStrong }} />
              </View>
              <GlassCard className="mb-3 ml-2 flex-1" highlight={on}>
                <View className="flex-row items-center">
                  <View className="flex-1 pr-2">
                    <Txt variant="accent">{on ? `${PRAYER_LABELS[s.key]}, şimdi` : PRAYER_LABELS[s.key]}</Txt>
                    <Txt className="text-lg font-bold">{s.title}</Txt>
                  </View>
                  <PlayButton audioKey={`taha:${s.key}`} label={`Tâhâ ${ayahRange(s)}`} onPress={() => (audio.key === `taha:${s.key}` && audio.status !== 'error' ? stopSound() : play(s))} />
                </View>
                <Txt variant="muted" className="mt-1">
                  {s.context}
                </Txt>
                {s.ayahs.map((n) => (
                  <View key={n} className="mt-2">
                    <Txt variant="arabic" style={{ fontSize: 23 }}>
                      {surahText(TAHA)[n - 1]}
                    </Txt>
                    <Txt className="font-medium" style={{ color: theme.accent }}>
                      {surahReading(TAHA)[n - 1]}
                    </Txt>
                    {meal ? <Txt className="mt-2">{meal[n - 1]}</Txt> : null}
                  </View>
                ))}
                <Txt variant="small" className="mt-2">
                  Tâhâ sûresi, {ayahRange(s)}. ayet
                </Txt>
              </GlassCard>
            </View>
          );
        })}
      </View>
      {failed ? (
        <Pressable onPress={loadMeal} className="py-2" accessibilityRole="button">
          <Txt variant="small" className="text-center" style={{ color: theme.accent }}>
            Meal için internet gerekiyor. Yeniden denemek için dokun.
          </Txt>
        </Pressable>
      ) : null}
      <Txt variant="small" className="mt-1 text-center">
        Durakların vakitlere dağılımı uygulamanın düzenlemesidir, dinî bir uygulama değildir. Meal: Diyanet İşleri.
      </Txt>
    </SubScreen>
  );
}
