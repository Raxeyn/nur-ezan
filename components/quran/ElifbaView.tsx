import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { Icon } from '@/components/Icon';
import { PlayButton } from '@/components/PlayButton';
import { ProgressBar } from '@/components/ProgressBar';
import { Txt } from '@/components/Txt';
import { formsOf, LESSONS, LETTERS, ruleSample, type ElifbaCell, type Lesson, type Letter } from '@/data/elifba';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotion } from '@/hooks/useMotion';
import { useTheme } from '@/hooks/useTheme';
import { stopSound, toggleSound } from '@/services/audioService';
import { ayahAudio, RECITER, SURAHS, type AyahRef } from '@/services/quranService';
import { hasArabicVoice, openVoiceSettings, speakArabic, stopSpeaking, useSpeaking } from '@/services/speech';
import { KEYS, readJSON, writeJSON } from '@/services/storage';
import { LetterQuiz } from './LetterQuiz';

const letterCell = (l: Letter): ElifbaCell => ({ id: `harf-${l.id}`, arabic: l.ar, okunus: l.ad, say: l.adAr });
const refLabel = (r: AyahRef) => `${SURAHS[r.surah - 1].turkishName} ${r.ayah}`;

/** Telefonun Arapça sesiyle okur */
function SpeakButton({ cell, size = 44 }: { cell: ElifbaCell; size?: number }) {
  const theme = useTheme();
  const on = useSpeaking() === cell.id;
  return (
    <Pressable
      onPress={() => (on ? stopSpeaking() : speakArabic(cell.id, cell.say))}
      hitSlop={6}
      className="items-center justify-center active:opacity-70"
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: on ? theme.accent : theme.accent + '24' }}
      accessibilityRole="button"
      accessibilityLabel={`${cell.okunus}, dinle`}
    >
      <Icon name={on ? 'stop' : 'volume-high-outline'} size={size * 0.44} color={on ? theme.onAccent : theme.accent} />
    </Pressable>
  );
}

/** Örnek ayeti hafızdan dinletir (internet gerekir) */
function AyahButton({ r }: { r: AyahRef }) {
  const key = `elifba:${r.surah}:${r.ayah}`;
  return (
    <PlayButton
      audioKey={key}
      label={`${refLabel(r)}. ayet`}
      onPress={() => {
        stopSpeaking();
        void toggleSound(ayahAudio(r), { key, title: refLabel(r), artist: RECITER });
      }}
    />
  );
}

/** Elif-Bâ: harften tecvide sıralı dersler. */
export function ElifbaView({ onNavigate }: { /** Ders değişti: sayfa başa alınır */ onNavigate: (id: string | null) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [voice, setVoice] = useState<boolean | null>(null);
  useEffect(() => {
    void readJSON<string[]>(KEYS.elifba).then((d) => Array.isArray(d) && setDone(d));
    void hasArabicVoice().then(setVoice);
    return () => {
      stopSpeaking();
      stopSound('elifba:');
    };
  }, []);
  const go = (id: string | null) => {
    stopSpeaking();
    stopSound('elifba:');
    setOpen(id);
    onNavigate(id);
  };
  const finish = (id: string) => {
    const next = done.includes(id) ? done : [...done, id];
    setDone(next);
    void writeJSON(KEYS.elifba, next);
    const i = LESSONS.findIndex((l) => l.id === id);
    go(LESSONS[i + 1]?.id ?? null);
  };

  if (open === 'quiz') return <LetterQuiz onClose={() => go(null)} />;
  const lesson = LESSONS.find((l) => l.id === open);
  if (lesson) return <LessonView key={lesson.id} lesson={lesson} index={LESSONS.indexOf(lesson)} done={done.includes(lesson.id)} voice={voice} onBack={() => go(null)} onFinish={() => finish(lesson.id)} />;
  return <LessonList done={done} onOpen={go} />;
}

function LessonList({ done, onOpen }: { done: string[]; onOpen: (id: string) => void }) {
  const theme = useTheme();
  const motion = useMotion();
  const count = LESSONS.filter((l) => done.includes(l.id)).length;
  const next = LESSONS.find((l) => !done.includes(l.id));
  return (
    <View className="mt-5">
      <GlassCard highlight>
        <View className="mb-2 flex-row items-baseline justify-between">
          <Txt className="text-lg font-bold">{count === LESSONS.length ? 'Bütün dersler bitti' : count ? 'Kaldığın yerden sür' : 'Kur’an okumaya başla'}</Txt>
          <Txt variant="muted">
            {count} / {LESSONS.length}
          </Txt>
        </View>
        <ProgressBar ratio={count / LESSONS.length} />
        <View className="mt-4 flex-row" style={{ gap: 10 }}>
          {next ? <Button className="flex-1" icon="play" label={next.title} onPress={() => onOpen(next.id)} /> : null}
          <Button className="flex-1" variant="ghost" label="Kendini dene" onPress={() => onOpen('quiz')} />
        </View>
      </GlassCard>
      <View className="mt-4" style={{ gap: 8 }}>
        {LESSONS.map((l, i) => {
          const ok = done.includes(l.id);
          return (
            <Animated.View key={l.id} entering={motion ? FadeInDown.delay(Math.min(i, 8) * 40).duration(320) : undefined}>
              <Pressable onPress={() => onOpen(l.id)} testID={`ders-${l.id}`} className="flex-row items-center px-3 py-2.5 active:opacity-70" style={{ borderRadius: 20, backgroundColor: theme.glass, borderWidth: 1, borderColor: theme.glassBorder }} accessibilityRole="button">
                <View style={{ width: 62, height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.accent + '1F' }}>
                  <Txt variant="arabic" allowFontScaling={false} numberOfLines={1} style={{ fontSize: (l.glyph.length > 2 && l.glyph.includes(' ') ? 19 : 24) / theme.fontScale, lineHeight: 54 / theme.fontScale, color: theme.accent }}>
                    {l.glyph}
                  </Txt>
                </View>
                <View className="ml-4 flex-1">
                  <Txt className="font-semibold">{l.title}</Txt>
                  <Txt variant="small">{i + 1}. ders</Txt>
                </View>
                <Icon name={ok ? 'checkmark-circle' : 'chevron-forward'} color={ok ? theme.accent : theme.textMuted} />
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

function LessonView({ lesson, index, done, voice, onBack, onFinish }: { lesson: Lesson; index: number; done: boolean; voice: boolean | null; onBack: () => void; onFinish: () => void }) {
  const theme = useTheme();
  const last = index === LESSONS.length - 1;
  const speaks = lesson.kind !== 'rules' && lesson.id !== 'durak';
  return (
    <View className="mt-4">
      <Pressable onPress={onBack} hitSlop={10} className="mb-2 flex-row items-center self-start py-1" accessibilityRole="button">
        <Icon name="chevron-back" size={20} color={theme.accent} />
        <Txt variant="accent" className="ml-0.5">
          Dersler
        </Txt>
      </Pressable>
      <Txt className="text-2xl font-bold">{lesson.title}</Txt>
      <Txt variant="muted" className="mb-4 mt-1">
        {lesson.intro}
      </Txt>
      {speaks && voice === false ? (
        <GlassCard className="mb-4">
          <Txt className="font-semibold">Telefonunda Arapça ses yok</Txt>
          <Txt variant="muted" className="mb-3 mt-1">
            Metin okuma ayarından Arapça ses verisini indirince harfler ve heceler okunur.
          </Txt>
          <Button variant="ghost" icon="settings-outline" label="Ses ayarını aç" onPress={() => void openVoiceSettings()} />
        </GlassCard>
      ) : null}

      {lesson.kind === 'letters' ? <Letters /> : lesson.kind === 'forms' ? <Forms /> : lesson.kind === 'pairs' ? <Pairs pairs={lesson.pairs} /> : lesson.kind === 'cells' ? <Cells cells={lesson.cells} columns={lesson.columns} /> : <Rules rules={lesson.rules} />}

      {speaks ? (
        <Txt variant="small" className="mt-4">
          Harf ve heceleri telefonunun Arapça sesi okur. Harflerin tam çıkış yerini bir hocadan dinleyerek öğrenmen en doğrusudur.
        </Txt>
      ) : null}
      <Button className="mt-4" icon={last ? 'checkmark' : 'chevron-forward'} label={last ? 'Dersi bitir' : done ? 'Sonraki ders' : 'Öğrendim, sonraki ders'} onPress={onFinish} />
    </View>
  );
}

function CellTile({ cell, active, columns, onPress }: { cell: ElifbaCell; active: boolean; columns: 3 | 4; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      className="items-center justify-center pb-2 active:opacity-70"
      style={{ width: columns === 4 ? '23.4%' : '31.8%', borderRadius: 18, backgroundColor: active ? theme.accent : theme.glass, borderWidth: 1, borderColor: active ? theme.accent : theme.glassBorder }}
      accessibilityRole="button"
      accessibilityLabel={cell.okunus}
      accessibilityState={{ selected: active }}
    >
      <Txt variant="arabic" allowFontScaling={false} numberOfLines={1} style={{ fontSize: 29 / theme.fontScale, lineHeight: 70 / theme.fontScale, textAlign: 'center', color: active ? theme.onAccent : theme.text }}>
        {cell.arabic}
      </Txt>
      <Txt variant="small" numberOfLines={1} style={{ color: active ? theme.onAccent : theme.textMuted }}>
        {cell.okunus}
      </Txt>
    </Pressable>
  );
}

const GRID = { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6 } as const;

function Letters() {
  const theme = useTheme();
  const h = useHaptics();
  const [sel, setSel] = useState(LETTERS[0]);
  return (
    <View>
      <GlassCard highlight>
        <View className="flex-row items-center">
          <Txt variant="arabic" allowFontScaling={false} style={{ fontSize: 62 / theme.fontScale, lineHeight: 128 / theme.fontScale, minWidth: 96, textAlign: 'center', color: theme.accent }}>
            {sel.ar}
          </Txt>
          <View className="ml-3 flex-1">
            <Txt className="text-2xl font-bold">{sel.ad}</Txt>
            <Txt variant="accent">{sel.ses === 'değişken' ? 'Kalın ya da ince okunur' : `${sel.ses[0].toLocaleUpperCase('tr-TR')}${sel.ses.slice(1)} harf`}</Txt>
          </View>
          <SpeakButton cell={letterCell(sel)} size={52} />
        </View>
        <Txt variant="muted">{sel.mahrec}</Txt>
        <View className="mt-3 flex-row items-center pt-3" style={{ borderTopWidth: 1, borderTopColor: theme.line }}>
          <View className="flex-1">
            <Txt className="font-semibold">Hafızdan dinle</Txt>
            <Txt variant="small">Bu harfin geçtiği ayet: {refLabel(sel.ayet)}</Txt>
          </View>
          <AyahButton r={sel.ayet} />
        </View>
      </GlassCard>
      <View className="mt-4" style={GRID}>
        {LETTERS.map((l) => (
          <CellTile
            key={l.id}
            cell={letterCell(l)}
            columns={4}
            active={sel.id === l.id}
            onPress={() => {
              h.tap();
              setSel(l);
              speakArabic(`harf-${l.id}`, l.adAr);
            }}
          />
        ))}
      </View>
    </View>
  );
}

function Forms() {
  const theme = useTheme();
  const head = ['Sonda', 'Ortada', 'Başta', 'Yalnız'];
  return (
    <GlassCard dense>
      <View className="flex-row py-2">
        {head.map((t) => (
          <Txt key={t} variant="small" className="flex-1 text-center">
            {t}
          </Txt>
        ))}
      </View>
      {LETTERS.map((l) => (
        <View key={l.id} className="flex-row items-center" style={{ borderTopWidth: 1, borderTopColor: theme.line }} accessible accessibilityLabel={`${l.ad}${l.bitismez ? ', sonraki harfe bitişmez' : ''}`}>
          {formsOf(l)
            .reverse()
            .map((f) => (
              <Txt key={f.yer} variant="arabic" allowFontScaling={false} style={{ flex: 1, fontSize: 28 / theme.fontScale, lineHeight: 66 / theme.fontScale, textAlign: 'center', color: f.yer === 'Yalnız' ? theme.accent : theme.text }}>
                {f.ar}
              </Txt>
            ))}
        </View>
      ))}
    </GlassCard>
  );
}

function Pairs({ pairs }: { pairs: { ids: string[]; fark: string }[] }) {
  return (
    <View style={{ gap: 10 }}>
      {pairs.map((p) => {
        const ls = p.ids.map((id) => LETTERS.find((l) => l.id === id)!);
        return (
          <GlassCard key={p.ids.join()}>
            <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-around' }}>
              {ls.map((l) => (
                <PairLetter key={l.id} letter={l} group={p.ids.join('-')} />
              ))}
            </View>
            <Txt variant="muted" className="mt-3">
              {p.fark}
            </Txt>
          </GlassCard>
        );
      })}
    </View>
  );
}

function PairLetter({ letter, group }: { letter: Letter; group: string }) {
  const theme = useTheme();
  const cell: ElifbaCell = { ...letterCell(letter), id: `${group}-${letter.id}` };
  return (
    <View className="items-center">
      <Txt variant="arabic" allowFontScaling={false} style={{ fontSize: 38 / theme.fontScale, lineHeight: 84 / theme.fontScale, color: theme.text }}>
        {letter.ar}
      </Txt>
      <Txt className="mb-2 font-semibold">{letter.ad}</Txt>
      <SpeakButton cell={cell} />
    </View>
  );
}

function Cells({ cells, columns }: { cells: ElifbaCell[]; columns: 3 | 4 }) {
  const theme = useTheme();
  const h = useHaptics();
  const [sel, setSel] = useState(cells[0]);
  return (
    <View>
      <GlassCard highlight>
        <View className="flex-row items-center">
          <Txt variant="arabic" allowFontScaling={false} style={{ fontSize: 46 / theme.fontScale, lineHeight: 104 / theme.fontScale, minWidth: 104, textAlign: 'center', color: theme.accent }}>
            {sel.arabic}
          </Txt>
          <View className="ml-3 flex-1">
            <Txt className="text-2xl font-bold">{sel.okunus}</Txt>
            {sel.bilgi ? <Txt variant="muted">{sel.bilgi}</Txt> : null}
          </View>
          {sel.say ? <SpeakButton cell={sel} size={52} /> : null}
        </View>
      </GlassCard>
      <View className="mt-4" style={GRID}>
        {cells.map((c) => (
          <CellTile
            key={c.id}
            cell={c}
            columns={columns}
            active={sel.id === c.id}
            onPress={() => {
              h.tap();
              setSel(c);
              if (c.say) speakArabic(c.id, c.say);
            }}
          />
        ))}
      </View>
    </View>
  );
}

function Rules({ rules }: { rules: Extract<Lesson, { kind: 'rules' }>['rules'] }) {
  const theme = useTheme();
  const samples = useMemo(() => new Map(rules.map((r) => [r.id, r.ornekler.map(ruleSample)])), [rules]);
  return (
    <View style={{ gap: 12 }}>
      {rules.map((r) => (
        <GlassCard key={r.id}>
          <Txt className="text-lg font-bold">{r.ad}</Txt>
          <Txt variant="muted" className="mt-1">
            {r.aciklama}
          </Txt>
          {r.harfler ? (
            <Txt variant="arabic" style={{ fontSize: 21, color: theme.accent }}>
              {r.harfler}
            </Txt>
          ) : null}
          {r.ornekler.map((o, i) => (
            <View key={`${o.ref.surah}:${o.ref.ayah}:${o.ilk}`} className="mt-2 flex-row items-center pt-2" style={{ borderTopWidth: 1, borderTopColor: theme.line }}>
              <AyahButton r={o.ref} />
              <View className="ml-3 flex-1">
                <Txt>{o.not}</Txt>
                <Txt variant="small">{refLabel(o.ref)}. ayet</Txt>
              </View>
              <Txt variant="arabic" style={{ fontSize: 25, maxWidth: '46%', marginLeft: 10 }}>
                {samples.get(r.id)![i]}
              </Txt>
            </View>
          ))}
        </GlassCard>
      ))}
      <Txt variant="small">Örnekler Kur’an’dan alınmıştır. Düğme, ayetin tamamını {RECITER} tilavetiyle okur.</Txt>
    </View>
  );
}
