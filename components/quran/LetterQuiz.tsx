import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { Icon } from '@/components/Icon';
import { ProgressBar } from '@/components/ProgressBar';
import { Txt } from '@/components/Txt';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { makeQuiz } from '@/services/elifbaQuiz';

const COUNT = 10;

/** Harfi gör, adını seç: 10 soru. Yanlışlar sonunda gösterilir. */
export function LetterQuiz({ onClose }: { onClose: () => void }) {
  const theme = useTheme();
  const h = useHaptics();
  const [round, setRound] = useState(0);
  const questions = useMemo(() => makeQuiz(COUNT, Math.random), [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  const q = questions[step];

  const back = (
    <Pressable onPress={onClose} hitSlop={10} className="mb-2 flex-row items-center self-start py-1" accessibilityRole="button">
      <Icon name="chevron-back" size={20} color={theme.accent} />
      <Txt variant="accent" className="ml-0.5">
        Dersler
      </Txt>
    </Pressable>
  );

  if (!q) {
    const missed = questions.filter((x) => wrong.includes(x.answer.id)).map((x) => x.answer);
    return (
      <View className="mt-4">
        {back}
        <GlassCard highlight>
          <Txt className="text-2xl font-bold">
            {COUNT - wrong.length} / {COUNT} doğru
          </Txt>
          <Txt variant="muted" className="mt-1">
            {missed.length ? 'Şu harflere yeniden bak:' : 'Bütün harfleri tanıdın.'}
          </Txt>
          <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, marginTop: missed.length ? 12 : 0 }}>
            {missed.map((l) => (
              <View key={l.id} className="items-center rounded-2xl px-4 pb-2" style={{ backgroundColor: theme.fill }}>
                <Txt variant="arabic" style={{ fontSize: 28 }}>
                  {l.ar}
                </Txt>
                <Txt variant="small">{l.ad}</Txt>
              </View>
            ))}
          </View>
        </GlassCard>
        <Button
          className="mt-4"
          icon="refresh"
          label="Yeniden dene"
          onPress={() => {
            setRound((r) => r + 1);
            setStep(0);
            setPicked(null);
            setWrong([]);
          }}
        />
      </View>
    );
  }

  return (
    <View className="mt-4">
      {back}
      <View className="mb-3 flex-row items-center" style={{ gap: 12 }}>
        <View className="flex-1">
          <ProgressBar ratio={step / COUNT} />
        </View>
        <Txt variant="small">
          {step + 1} / {COUNT}
        </Txt>
      </View>
      <GlassCard highlight className="items-center">
        <Txt variant="arabic" allowFontScaling={false} style={{ fontSize: 92 / theme.fontScale, lineHeight: 190 / theme.fontScale, color: theme.accent }}>
          {q.answer.ar}
        </Txt>
      </GlassCard>
      <Txt className="mb-3 mt-4 text-center font-semibold">Bu hangi harf?</Txt>
      <View className="flex-row flex-wrap" style={{ gap: 10 }}>
        {q.options.map((o) => {
          const right = picked && o.id === q.answer.id;
          const bad = picked === o.id && o.id !== q.answer.id;
          return (
            <Pressable
              key={o.id}
              testID={`secenek-${o.id}`}
              disabled={!!picked}
              onPress={() => {
                setPicked(o.id);
                if (o.id === q.answer.id) h.success();
                else {
                  h.tap();
                  setWrong((w) => [...w, q.answer.id]);
                }
              }}
              className="items-center justify-center active:opacity-70"
              style={{ width: '48%', minHeight: 58, borderRadius: 18, borderWidth: 1.5, borderColor: right ? theme.accent : bad ? theme.danger : theme.glassBorder, backgroundColor: right ? theme.accent + '2E' : theme.glass }}
              accessibilityRole="button"
            >
              <Txt className="text-lg font-semibold" style={{ color: right ? theme.accent : bad ? theme.danger : theme.text }}>
                {o.ad}
              </Txt>
            </Pressable>
          );
        })}
      </View>
      {picked ? (
        <Button
          className="mt-4"
          icon="chevron-forward"
          label={step + 1 < COUNT ? 'Sonraki harf' : 'Sonucu gör'}
          onPress={() => {
            setPicked(null);
            setStep((s) => s + 1);
          }}
        />
      ) : null}
    </View>
  );
}
