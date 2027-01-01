import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { Glass, tint } from '@/components/Glass';
import { GlassButton } from '@/components/GlassButton';
import { GlassCard } from '@/components/GlassCard';
import { Icon } from '@/components/Icon';
import { ProgressBar } from '@/components/ProgressBar';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { ABDEST_GUIDES, type AbdestGuide, type AbdestStep } from '@/data/abdest';
import { ABDEST_SES } from '@/data/abdestSes';
import { useSettings } from '@/context/SettingsContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotion } from '@/hooks/useMotion';
import { useTheme } from '@/hooks/useTheme';
import { playSound, stopSound } from '@/services/audioService';
import { speakTurkish, stopSpeaking } from '@/services/speech';

/** Videoda bir adım en az bu kadar durur */
const STEP_MS = 4800;

/** Çizimlerin en / boy oranı */
const RATIO = 480 / 420;

function Tag({ label, strong }: { label: string; strong?: boolean }) {
  const theme = useTheme();
  return (
    <View className="rounded-full px-3 py-1" style={{ backgroundColor: strong ? tint(theme.accent, 0.24) : theme.fill, borderWidth: 1, borderColor: strong ? tint(theme.accent, 0.5) : theme.glassBorder }}>
      <Txt variant="small" style={{ fontWeight: '600', color: strong ? theme.accent : theme.textMuted }}>
        {label}
      </Txt>
    </View>
  );
}

function Bullets({ items, check }: { items: string[]; check?: boolean }) {
  const theme = useTheme();
  return (
    <View style={{ gap: 10 }}>
      {items.map((t) => (
        <View key={t} className="flex-row">
          <View className="mr-3 mt-0.5">
            {check ? <Icon name="checkmark-circle" size={19} color={theme.accent} /> : <View style={{ marginTop: 7, marginHorizontal: 6, width: 7, height: 7, borderRadius: 4, backgroundColor: theme.accent }} />}
          </View>
          <Txt className="flex-1">{t}</Txt>
        </View>
      ))}
    </View>
  );
}

function StepText({ step }: { step: AbdestStep }) {
  const theme = useTheme();
  return (
    <>
      <View className="flex-row" style={{ gap: 8 }}>
        <Tag label={step.hukum === 'farz' ? 'Farz' : 'Sünnet'} strong={step.hukum === 'farz'} />
        {step.count ? <Tag label={step.count} /> : null}
      </View>
      <Txt variant="h2" className="mt-3" accessibilityRole="header">
        {step.title}
      </Txt>
      <Txt className="mt-1.5 text-base">{step.text}</Txt>
      {step.note ? (
        <View className="mt-3 flex-row">
          <Icon name="information-circle-outline" size={17} color={theme.textMuted} />
          <Txt variant="muted" className="ml-2 flex-1">
            {step.note}
          </Txt>
        </View>
      ) : null}
    </>
  );
}

/** Namaz abdesti ve gusül: her adım hareketli resimle; "Videoyu izle" adımları sesli anlatıp kendiliğinden ilerletir. */
export default function AbdestScreen() {
  const params = useLocalSearchParams<{ tur?: string }>();
  const theme = useTheme();
  const h = useHaptics();
  const motion = useMotion();
  const { width } = useWindowDimensions();
  const { settings } = useSettings();
  const [playing, setPlaying] = useState(false);
  const [voice, setVoice] = useState(true);
  const [id, setId] = useState<AbdestGuide['id']>(params.tur === 'gusul' ? 'gusul' : 'abdest');
  const [index, setIndex] = useState(0);
  const guide = ABDEST_GUIDES.find((g) => g.id === id) ?? ABDEST_GUIDES[0];
  const done = index >= guide.steps.length;
  const step = guide.steps[Math.min(index, guide.steps.length - 1)];
  const full = width - 36;
  const tile = Math.floor((full - 20) / 3);
  const go = (i: number) => {
    setPlaying(false);
    if (i >= guide.steps.length) h.success();
    else h.select();
    setIndex(i);
  };

  // Video: adım okunur, en az STEP_MS durur, sonra sıradakine geçer
  const last = guide.steps.length;
  const advance = useCallback(() => setIndex((i) => Math.min(last, i + 1)), [last]);
  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      setPlaying(false);
      h.success();
      return;
    }
    let gone = false;
    let waited = false;
    let spoken = !voice;
    const next = () => waited && spoken && advance();
    const t = setTimeout(() => {
      waited = true;
      next();
    }, STEP_MS);
    if (voice) {
      const x = guide.steps[index];
      const end = () => {
        spoken = true;
        next();
      };
      const phone = () => speakTurkish(`abdest-${id}-${index}`, `${x.title}. ${x.count ? `${x.count}. ` : ''}${x.text}`, end);
      const clip = ABDEST_SES[`${id}-${x.id}`];
      if (clip) {
        void playSound(clip, { key: `abdest:${id}-${x.id}`, title: `${x.title} · elevenlabs.io`, artist: guide.label, album: 'Abdest' }, (p) => p.didJustFinish && !gone && end()).then((res) => !res.ok && !gone && phone());
      } else phone();
    }
    // Ses motoru hiç yanıt vermezse video takılı kalmaz
    const guard = setTimeout(() => !spoken && advance(), 20000);
    return () => {
      clearTimeout(t);
      gone = true;
      clearTimeout(guard);
      stopSpeaking();
      stopSound('abdest:');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, index, voice, id]);
    const play = () => {
    h.medium();
    if (!playing && done) setIndex(0);
    setPlaying(!playing);
  };

  return (
    <SubScreen title="Abdest" back="Geri" subtitle={guide.intro}>
      <View className="mt-5">
        <Segmented<AbdestGuide['id']>
          options={ABDEST_GUIDES.map((g) => ({ id: g.id, label: g.label }))}
          value={id}
          onChange={(v) => {
            setPlaying(false);
            setId(v);
            setIndex(0);
          }}
        />
      </View>

      <View className="mt-4 overflow-hidden" style={{ borderRadius: 28, borderWidth: 1, borderColor: theme.glassBorder, backgroundColor: theme.glass }}>
        <Glass radius={28} />
        <Animated.View key={`${id}-${index}`} entering={motion ? FadeIn.duration(260) : undefined}>
          <Pressable onPress={play} accessibilityRole="button" accessibilityLabel={playing ? 'Videoyu durdur' : `${step.title}. Videoyu oynat`}>
            {/* Alttaki resim, animasyon açılana kadar görünür */}
            <Image source={step.image} style={{ width: full - 2, height: (full - 2) / RATIO }} resizeMode="cover" accessible={false} />
            {settings.liteMode ? null : <Image source={step.anim} style={{ position: 'absolute', width: full - 2, height: (full - 2) / RATIO }} resizeMode="cover" fadeDuration={0} accessible={false} />}
          </Pressable>
          <View className="p-5">
            {done ? (
              <>
                <Txt variant="h2">{id === 'gusul' ? 'Guslün tamam' : 'Abdestin tamam'}</Txt>
                <Txt className="mt-1.5 text-base">Allah kabul etsin. Abdestten sonra kelime-i şehadet getirmek güzeldir.</Txt>
                <Txt variant="arabic" className="mt-3">
                  أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ
                </Txt>
              </>
            ) : (
              <StepText step={step} />
            )}
          </View>
        </Animated.View>
        <View className="px-5 pb-5">
          <View className="mb-5 flex-row" style={{ gap: 10 }}>
            <Button className="flex-1" icon={playing ? 'pause' : 'play'} label={playing ? 'Durdur' : done ? 'Videoyu yeniden izle' : index ? 'Buradan izle' : 'Videoyu izle'} onPress={play} />
            <GlassButton icon={voice ? 'volume-high-outline' : 'volume-mute-outline'} label={voice ? 'Sesli anlatım açık' : 'Sesli anlatım kapalı'} size={50} active={voice} onPress={() => setVoice((v) => !v)} />
          </View>
          <View className="mb-4 flex-row items-center">
            <View className="mr-3 flex-1">
              <ProgressBar ratio={Math.min(1, (index + (done ? 0 : 1)) / guide.steps.length)} />
            </View>
            <Txt variant="small" style={{ fontVariant: ['tabular-nums'] }}>
              {Math.min(index + 1, guide.steps.length)} / {guide.steps.length}
            </Txt>
          </View>
          <View className="flex-row" style={{ gap: 10 }}>
            <Button className="flex-1" variant="ghost" icon="chevron-back" label="Geri" disabled={index === 0} onPress={() => go(index - 1)} />
            {done ? <Button className="flex-1" icon="reset" label="Baştan" onPress={() => go(0)} /> : <Button className="flex-1" variant="ghost" label={index === guide.steps.length - 1 ? 'Bitir' : 'Sonraki'} onPress={() => go(index + 1)} />}
          </View>
        </View>
      </View>

      <Txt className="mb-2.5 ml-1 mt-7 text-base font-semibold" accessibilityRole="header">
        Bütün adımlar
      </Txt>
      <View className="flex-row flex-wrap" style={{ gap: 10 }}>
        {guide.steps.map((s, i) => {
          const on = i === index;
          return (
            <Pressable key={s.id} onPress={() => go(i)} style={{ width: tile }} className="active:opacity-80" accessibilityRole="button" accessibilityLabel={`${i + 1}. adım: ${s.title}`} accessibilityState={{ selected: on }}>
              <View style={{ borderRadius: 18, overflow: 'hidden', borderWidth: 2, borderColor: on ? theme.accent : 'transparent' }}>
                <Image source={s.image} style={{ width: tile - 4, height: (tile - 4) / RATIO }} accessible={false} />
              </View>
              <Txt variant="small" className="mb-1 mt-1 text-center" numberOfLines={2} style={on ? { color: theme.accent, fontWeight: '600' } : { color: theme.text }}>
                {i + 1}. {s.title}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      <Section title={`${id === 'gusul' ? 'Guslün' : 'Abdestin'} farzları`}>
        <Bullets items={guide.farz} check />
      </Section>
      <Section title={guide.when.title}>
        <Bullets items={guide.when.items} />
      </Section>
      <GlassCard className="mt-4">
        <Bullets items={guide.notes} />
      </GlassCard>
      <Txt variant="small" className="mt-4 text-center">
        Adımlar Diyanet İşleri Başkanlığı’nın yayımladığı bilgilere göre, Hanefî mezhebi esas alınarak hazırlandı. Özel durumun için müftülüğe danış.{Object.keys(ABDEST_SES).length ? ' Anlatım sesi yapay zekâ ile üretildi: ElevenLabs (elevenlabs.io).' : ''}
      </Txt>
    </SubScreen>
  );
}
