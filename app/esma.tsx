import { LinearGradient } from 'expo-linear-gradient';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, Share, TextInput, View } from 'react-native';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { ESMA_COLORS } from '@/components/esma/EsmaCard';
import { Icon } from '@/components/Icon';
import { ProgressBar } from '@/components/ProgressBar';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { ESMA, esmaOfDay, type Esma } from '@/data/esma';
import { ESMA_SES } from '@/data/esmaSes';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { foldTr } from '@/services/quranText';
import { playSound, stopSound, toggleSound, useAudio } from '@/services/audioService';
import { KEYS, readJSON, writeJSON } from '@/services/storage';

const Cell = memo(function Cell({ e, known, onOpen }: { e: Esma; known: boolean; onOpen: (e: Esma) => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => onOpen(e)}
      className="active:opacity-70"
      style={{ width: '48.5%', marginBottom: 12, paddingHorizontal: 12, paddingBottom: 14, paddingTop: 10, borderRadius: 20, backgroundColor: theme.glass, borderWidth: 1, borderColor: known ? theme.accent : theme.glassBorder }}
      accessibilityRole="button"
      accessibilityLabel={`${e.no}. ${e.name}. ${e.meaning}${known ? ' Öğrenildi.' : ''}`}
    >
      <View className="flex-row items-center justify-between">
        <Txt variant="small">{e.no}</Txt>
        {known ? <Icon name="checkmark-circle" size={16} color={theme.accent} /> : null}
      </View>
      <Txt variant="arabic" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 27, lineHeight: 68, textAlign: 'center', color: theme.accent }}>
        {e.arabic}
      </Txt>
      <Txt className="text-center font-bold">{e.name}</Txt>
      <Txt variant="small" className="mt-1 text-center" numberOfLines={4}>
        {e.meaning}
      </Txt>
    </Pressable>
  );
});

/** Esmaül Hüsna: 99 isim, anlamı, sesli okunuşu ve öğrenme takibi. */
export default function EsmaScreen() {
  const theme = useTheme();
  const h = useHaptics();
  const audio = useAudio();
  const today = useMemo(() => esmaOfDay(), []);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<Esma | null>(null);
  const [known, setKnown] = useState<number[]>([]);
  /** Baştan dinlemede sıradaki isim */
  const [listening, setListening] = useState<number | null>(null);

  useEffect(() => {
    void readJSON<number[]>(KEYS.esma).then((v) => Array.isArray(v) && setKnown(v));
    return () => stopSound('esma:');
  }, []);

  /** Bütün isimleri sırayla okur */
  const playAll = (no: number) => {
    const e = ESMA[no - 1];
    setListening(no);
    void playSound(ESMA_SES[no], { key: `esma:${no}`, title: `${no}. ${e.name}`, artist: e.meaning, album: 'Esmaül Hüsna' }, (p) => {
      if (!p.didJustFinish) return;
      if (no < ESMA.length) playAll(no + 1);
      else setListening(null);
    });
  };
  const running = listening !== null && audio.key === `esma:${listening}` && audio.status !== 'error';

  const toggleKnown = (no: number) => {
    h.select();
    const next = known.includes(no) ? known.filter((n) => n !== no) : [...known, no];
    setKnown(next);
    void writeJSON(KEYS.esma, next);
  };
  const go = (step: number) => {
    if (!open) return;
    h.tap();
    stopSound('esma:');
    setOpen(ESMA[(open.no - 1 + step + ESMA.length) % ESMA.length]);
  };
  const close = () => {
    stopSound('esma:');
    setOpen(null);
  };
  const onOpen = useCallback(
    (e: Esma) => {
      h.tap();
      setOpen(e);
    },
    [h],
  );

  const q = foldTr(query.trim());
  const list = useMemo(() => (q ? ESMA.filter((e) => String(e.no) === q || foldTr(`${e.name} ${e.meaning}`).includes(q)) : ESMA), [q]);
  const isKnown = open ? known.includes(open.no) : false;
  const reading = open ? audio.key === `esma:${open.no}` && audio.status !== 'error' : false;

  return (
    <SubScreen back="Geri" title="Esmaül Hüsna" subtitle="Allah’ın 99 güzel ismi">
      <Pressable onPress={() => onOpen(today)} accessibilityRole="button" accessibilityLabel={`Günün ismi: ${today.name}. ${today.meaning}`}>
        <LinearGradient colors={ESMA_COLORS.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ marginTop: 16, borderRadius: 28, paddingTop: 18, paddingBottom: 24, paddingHorizontal: 20, alignItems: 'center' }}>
          <Txt className="text-sm font-semibold" style={{ color: ESMA_COLORS.gold }}>
            Günün ismi
          </Txt>
          <Txt variant="arabic" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 50, lineHeight: 124, textAlign: 'center', color: ESMA_COLORS.gold }}>
            {today.arabic}
          </Txt>
          <Txt className="text-2xl font-bold" style={{ color: ESMA_COLORS.text }}>
            {today.name}
          </Txt>
          <Txt className="mt-1 text-center" style={{ color: ESMA_COLORS.soft }}>
            {today.meaning}
          </Txt>
        </LinearGradient>
      </Pressable>

      {ESMA_SES[1] ? (
        <Button
          className="mt-4"
          icon={running ? 'stop' : 'play'}
          label={running ? `Durdur (${listening}. ${ESMA[(listening ?? 1) - 1].name})` : '99 ismi baştan dinle'}
          onPress={() => {
            h.tap();
            if (running) stopSound('esma:');
            else playAll(1);
          }}
        />
      ) : null}

      <View className="mt-5">
        <View className="mb-2 flex-row justify-between">
          <Txt className="font-semibold">Öğrendiklerin</Txt>
          <Txt variant="muted">{known.length} / 99</Txt>
        </View>
        <ProgressBar ratio={known.length / ESMA.length} />
      </View>

      <View className="mb-4 mt-5 flex-row items-center rounded-2xl px-4" style={{ backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder }}>
        <Icon name="search" size={18} color={theme.textMuted} />
        <TextInput value={query} onChangeText={setQuery} placeholder="İsim, anlam ya da sıra ara" placeholderTextColor={theme.textMuted} autoCorrect={false} className="ml-2 flex-1 py-3" style={{ color: theme.text, fontSize: 16, minWidth: 0 }} accessibilityLabel="Esmaül Hüsna’da ara" />
      </View>

      <View className="flex-row flex-wrap justify-between">
        {list.map((e) => (
          <Cell key={e.no} e={e} known={known.includes(e.no)} onOpen={onOpen} />
        ))}
      </View>
      {list.length === 0 ? (
        <Txt variant="muted" className="py-6 text-center">
          Bu aramaya uyan isim yok. Daha kısa bir kelime dene.
        </Txt>
      ) : null}
      <Txt variant="small" className="mt-2 text-center">
        Sıralama Tirmizî’deki rivayete göredir. Anlamlar kısa açıklamadır.{ESMA_SES[1] ? ' Ses yapay zekâ ile üretildi: ElevenLabs (elevenlabs.io).' : ''}
      </Txt>

      <BottomSheet visible={open !== null} title={open ? `${open.no}. isim` : ''} onClose={close}>
        {open ? (
          <View className="items-center">
            <Txt variant="arabic" numberOfLines={1} adjustsFontSizeToFit style={{ width: '100%', fontSize: 54, lineHeight: 134, textAlign: 'center', color: theme.accent }}>
              {open.arabic}
            </Txt>
            <Txt className="text-center text-2xl font-bold">{open.name}</Txt>
            <Txt className="mt-2 text-center">{open.meaning}</Txt>
            <View className="mt-5 w-full flex-row" style={{ gap: 10 }}>
              {ESMA_SES[open.no] ? <Button className="flex-1" icon={reading ? 'stop' : 'volume-high-outline'} label={reading ? 'Durdur' : 'Dinle'} onPress={() => void toggleSound(ESMA_SES[open.no], { key: `esma:${open.no}`, title: `${open.no}. ${open.name}`, artist: open.meaning, album: 'Esmaül Hüsna' })} /> : null}
              <Button className="flex-1" variant="ghost" icon={isKnown ? 'checkmark-circle' : 'checkmark-circle-outline'} label={isKnown ? 'Öğrenildi' : 'Öğrendim'} onPress={() => toggleKnown(open.no)} />
            </View>
            <View className="mt-3 w-full flex-row" style={{ gap: 10 }}>
              <Button className="flex-1" variant="ghost" icon="chevron-back" label="Önceki" onPress={() => go(-1)} />
              <Button className="flex-1" variant="ghost" icon="chevron-forward" label="Sonraki" onPress={() => go(1)} />
            </View>
            <Pressable onPress={() => void Share.share({ message: `${open.arabic}\n${open.name}\n${open.meaning}` }).catch(() => {})} className="mt-4 flex-row items-center py-2" accessibilityRole="button">
              <Icon name="share-social-outline" size={18} color={theme.textMuted} />
              <Txt variant="muted" className="ml-2">
                Paylaş
              </Txt>
            </Pressable>
          </View>
        ) : null}
      </BottomSheet>
    </SubScreen>
  );
}
