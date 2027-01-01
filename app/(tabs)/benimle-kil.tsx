import { Icon } from '@/components/Icon';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, Switch, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { Karaoke } from '@/components/Karaoke';
import { PostureFigure } from '@/components/PostureFigure';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { Springy } from '@/components/Springy';
import { Txt } from '@/components/Txt';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { useTracker } from '@/context/TrackerContext';
import { ABDEST, GUSUL } from '@/data/abdest';
import { buildFlow, POSTURE_STRIP, PRAYER_PLANS, stripPosture, type Hoca } from '@/data/namaz';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { pauseSound, playSound, resumeSound, stopSound } from '@/services/audioService';
import { ymd } from '@/services/prayerTimeService';
import { dateForPrayer, hasStarted, NAMAZ_LABELS, type TrackedPrayer } from '@/services/prayerTracker';

const PLAN_PRAYER: Record<string, TrackedPrayer> = { sabah: 'imsak', ogle: 'ogle', ikindi: 'ikindi', aksam: 'aksam', yatsi: 'yatsi' };

export default function BenimleKilScreen() {
  const params = useLocalSearchParams<{ plan?: string }>();
  const { settings, update } = useSettings();
  const theme = useTheme();
  const h = useHaptics();
  const lite = settings.liteMode;

  const [planId, setPlanId] = useState(params.plan ?? 'aksam');
  const plan = PRAYER_PLANS.find((p) => p.id === planId) ?? PRAYER_PLANS[0];
  const steps = useMemo(() => buildFlow(plan, settings.hoca), [plan, settings.hoca]);

  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const [paused, setPaused] = useState(false);
  const [word, setWord] = useState(0);
  const [done, setDone] = useState(false);
  const { tracker, mark } = useTracker();
  const { today } = usePrayer();
  const [audioMissing, setAudioMissing] = useState(false);
  const [audioSynced, setAudioSynced] = useState(false);
  const prevPosture = useRef<string | null>(null);
  const autoRef = useRef(auto);
  autoRef.current = auto;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const wordsLenRef = useRef(0);

  useEffect(() => {
    if (params.plan) setPlanId(params.plan);
  }, [params.plan]);

  const step = steps[Math.min(index, steps.length - 1)];
  const words = useMemo(() => {
    if (!step?.okuma) return [];
    const base = step.okuma.okunus.split(/\s+/);
    const rep = step.okuma.tekrar ?? 1;
    return Array.from({ length: rep }, () => base).flat();
  }, [step]);
  wordsLenRef.current = words.length;

  const reset = useCallback(() => {
    stopSound('namaz');
    setStarted(false);
    setIndex(0);
    setWord(0);
    setDone(false);
    setPaused(false);
    setAudioMissing(false);
    prevPosture.current = null;
  }, []);

  // Plan ya da hoca değişince baştan
  useEffect(reset, [planId, settings.hoca, reset]);
  useEffect(() => () => stopSound('namaz'), []);

  const next = useCallback(() => {
    setWord(0);
    if (index >= steps.length - 1) setDone(true);
    else setIndex(index + 1);
  }, [index, steps.length]);

  const back = useCallback(() => {
    setWord(0);
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  // Adım değişince: titreşim + gerçek MP3 ses oynatma
  useEffect(() => {
    if (!started || done || !step) return;
    if (prevPosture.current !== step.posture) {
      h.medium();
      prevPosture.current = step.posture;
    }
    if (settings.voiceGuide && !paused && step.okuma && step.audioSource) {
      setAudioSynced(true);
      setAudioMissing(false);
      void playSound(
        step.audioSource,
        {
          key: 'namaz',
          title: `${plan.label} · ${step.title}`,
          artist: settings.hoca === 'erkek' ? 'Erkek Hoca · Benimle Kıl' : 'Kadın Hoca · Benimle Kıl',
          album: 'Taha Namaz Rehberi',
        },
        (progress) => {
          if (progress.duration > 0 && wordsLenRef.current > 0) {
            const ratio = Math.min(1, progress.currentTime / progress.duration);
            setWord(Math.min(wordsLenRef.current, Math.floor(ratio * wordsLenRef.current)));
          }
          if (progress.didJustFinish && autoRef.current && !pausedRef.current) {
            if (step.endsRekat) h.success();
            next();
          }
        },
      ).then((res) => {
        if (!res.ok) {
          setAudioSynced(false);
          setAudioMissing(res.reason === 'missing');
        }
      });
    } else {
      stopSound('namaz');
      setAudioSynced(false);
      setAudioMissing(Boolean(settings.voiceGuide && step.okuma && !step.audioSource));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, started, done]);

  // Ses dosyası olmayan adımlarda (Niyet, Celse, Tekbir vb.) zamanlayıcı bazlı karaoke ve otomatik geçiş
  useEffect(() => {
    if (!started || paused || done || audioSynced || !step?.okuma || words.length === 0) return;
    const per = step.okuma.ms / words.length;
    const id = setInterval(() => setWord((w) => (w >= words.length ? w : w + 1)), Math.max(180, per));
    return () => clearInterval(id);
  }, [started, paused, done, audioSynced, step, words.length]);

  useEffect(() => {
    if (!started || !auto || paused || done || audioSynced || !step) return;
    const id = setTimeout(() => {
      if (step.endsRekat) h.success();
      next();
    }, step.durationMs);
    return () => clearTimeout(id);
  }, [started, auto, paused, done, audioSynced, step, next, h]);

  useEffect(() => {
    if (done) {
      stopSound('namaz');
      h.success();
      if (plan.id === 'aksam') {
        const key = ymd(new Date());
        if (!settings.microGoalDone.includes(key)) update({ microGoalDone: [...settings.microGoalDone, key].slice(-365) });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  // Bu ekran bir prova da olabilir: namaz, yalnızca kullanıcı onaylarsa ve vakti girdiyse takibe yazılır
  const tracked = PLAN_PRAYER[plan.id];
  const trackDate = tracked ? dateForPrayer(tracked, today?.times.imsak) : '';
  const canTrack = done && !!tracked && hasStarted(trackDate, tracked, today);
  const alreadyTracked = canTrack && !!tracker.days[trackDate]?.[tracked];

  const activeStrip = step ? stripPosture(step.posture) : 'kiyam';
  const progress = steps.length ? (index + 1) / steps.length : 0;

  return (
    <Screen>
      <PageHeader title="Benimle Kıl" subtitle="Acele yok, yargı yok. Adım adım birlikte kılalım." />

      <Segmented<Hoca>
        options={[
          { id: 'erkek', label: 'Erkek' },
          { id: 'kadin', label: 'Kadın' },
        ]}
        value={settings.hoca}
        onChange={(v) => update({ hoca: v })}
      />

      {!started ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 16, marginHorizontal: -18 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}>
            {PRAYER_PLANS.map((p) => {
              const active = p.id === planId;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => {
                    h.select();
                    setPlanId(p.id);
                  }}
                  className="rounded-2xl px-4 py-3"
                  style={{ backgroundColor: active ? theme.accent + '30' : theme.fill, borderWidth: 1, borderColor: active ? theme.accent : theme.glassBorder }}
                >
                  <Txt className="font-semibold">{p.label}</Txt>
                  <Txt variant="small">{p.rekat} rekat</Txt>
                </Pressable>
              );
            })}
          </ScrollView>

          <GlassCard className="mt-4" highlight>
            <View className="items-center">
              <PostureFigure posture="kiyam" hoca={settings.hoca} color={theme.accent} size={130} />
            </View>
            <Txt variant="h2" className="mt-2 text-center">
              {plan.label} · {plan.rekat} rekat
            </Txt>
            <Txt variant="muted" className="mt-1 text-center">
              {plan.hint}. Toplam {steps.length} adım; her adımda ne yapacağını ve ne okuyacağını göstereceğim.
            </Txt>
            <View className="mt-4 flex-row items-center justify-between">
              <Txt>Otomatik geçiş</Txt>
              <Switch value={auto} onValueChange={setAuto} trackColor={{ true: theme.accent, false: theme.fillStrong }} thumbColor="#fff" />
            </View>
            <View className="mt-2 flex-row items-center justify-between">
              <Txt>Sesli anlatım</Txt>
              <Switch value={settings.voiceGuide} onValueChange={(v) => update({ voiceGuide: v })} trackColor={{ true: theme.accent, false: theme.fillStrong }} thumbColor="#fff" />
            </View>
            <Button className="mt-4" label="Başlayalım" icon="play" onPress={() => setStarted(true)} />
          </GlassCard>

          <Txt className="mb-2.5 ml-1 mt-7 text-base font-semibold" accessibilityRole="header">
            Namazdan önce
          </Txt>
          <View className="flex-row" style={{ gap: 12 }}>
            {[
              { guide: ABDEST, image: ABDEST.steps[4].image, hint: 'Videolu, sesli anlatım' },
              { guide: GUSUL, image: GUSUL.steps[6].image, hint: 'Boy abdesti, videolu' },
            ].map(({ guide, image, hint }) => (
              <Springy
                key={guide.id}
                outer={{ flex: 1 }}
                onPress={() => {
                  h.tap();
                  router.push({ pathname: '/abdest', params: { tur: guide.id } });
                }}
                style={{ borderRadius: 24, overflow: 'hidden', backgroundColor: theme.glass, borderWidth: 1, borderColor: theme.glassBorder }}
                accessibilityRole="button"
                accessibilityLabel={`${guide.label}: ${hint}`}
              >
                <Image source={image} style={{ width: '100%', height: 128 }} resizeMode="cover" accessible={false} />
                <View className="p-3">
                  <Txt className="font-semibold">{guide.label}</Txt>
                  <Txt variant="small">{hint}</Txt>
                </View>
              </Springy>
            ))}
          </View>

          <GlassCard className="mt-4">
            <View className="flex-row">
              <Icon name="information-circle-outline" size={18} color={theme.accent} />
              <Txt variant="small" className="ml-2 flex-1">
                Bu bir öğrenme ve prova modudur. Abdestli olarak, kıbleye dönüp ekranı takip ederek çalış. Okumaları ezberledikçe ekrana bakmadan kılmaya geçeceksin. Allah niyetini ve gayretini bilir.
              </Txt>
            </View>
          </GlassCard>
        </>
      ) : done ? (
        <Animated.View entering={lite ? undefined : FadeIn.duration(500)}>
          <GlassCard className="mt-6" highlight>
            <View className="items-center py-4">
              <Icon name="heart" size={52} color={theme.accent} />
              <Txt variant="h2" className="mt-3 text-center">
                Tebrikler! {plan.label} tamamlandı.
              </Txt>
              <Txt variant="muted" className="mt-2 text-center">
                Allah kabul etsin. Bugün attığın bu adım çok kıymetli. Yarın yine birlikte kılalım mı?
              </Txt>
              {canTrack ? (
                <Button
                  className="mt-5 self-stretch"
                  label={alreadyTracked ? 'Takibe eklendi' : `${NAMAZ_LABELS[tracked]} namazımı kıldım`}
                  icon={alreadyTracked ? 'checkmark-circle' : 'checkmark'}
                  disabled={alreadyTracked}
                  onPress={() => mark(trackDate, tracked, 'kilindi')}
                />
              ) : null}
              <Button className={`${canTrack ? 'mt-2' : 'mt-5'} self-stretch`} variant={canTrack ? 'ghost' : 'primary'} label="Tekrar kıl" icon="refresh" onPress={reset} />
            </View>
          </GlassCard>
        </Animated.View>
      ) : (
        <>
          {/* Rekat takibi */}
          <View className="mt-4 flex-row items-center justify-between">
            <View className="flex-row gap-1.5">
              {Array.from({ length: plan.rekat }, (_, i) => (
                <View
                  key={i}
                  className="h-8 w-8 items-center justify-center rounded-full"
                  style={{ backgroundColor: i + 1 < step.rekat ? theme.accent : i + 1 === step.rekat ? theme.accent + '40' : theme.fill, borderWidth: 1, borderColor: theme.accent + '66' }}
                >
                  <Txt className="text-xs font-bold" style={{ color: i + 1 < step.rekat ? theme.onAccent : theme.text }}>
                    {i + 1}
                  </Txt>
                </View>
              ))}
            </View>
            <Txt variant="accent">
              {step.rekat}. Rekat · {index + 1}/{steps.length}
            </Txt>
          </View>
          <View className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: theme.fill }}>
            <View className="h-full rounded-full" style={{ width: `${progress * 100}%`, backgroundColor: theme.accent }} />
          </View>

          {/* Postür akışı */}
          <View className="mt-3 flex-row items-center justify-between">
            {POSTURE_STRIP.map((p, i) => {
              const active = p.id === activeStrip;
              return (
                <View key={p.id} className="flex-1 flex-row items-center">
                  <View className="flex-1 items-center rounded-xl py-1.5" style={{ backgroundColor: active ? theme.accent : theme.fill }}>
                    <Txt className="text-xs font-semibold" style={{ color: active ? theme.onAccent : theme.textMuted }}>
                      {p.label}
                    </Txt>
                  </View>
                  {i < POSTURE_STRIP.length - 1 ? <Icon name="chevron-forward" size={12} color={theme.textMuted} /> : null}
                </View>
              );
            })}
          </View>

          <Animated.View key={step.id} entering={lite ? undefined : FadeIn.duration(350)} exiting={lite ? undefined : FadeOut.duration(150)}>
            <GlassCard className="mt-4" highlight>
              <View className="flex-row items-center">
                <PostureFigure posture={step.posture} hoca={settings.hoca} color={theme.accent} size={92} />
                <View className="ml-3 flex-1">
                  <Txt variant="h2">{step.title}</Txt>
                  <Txt variant="muted" className="mt-1">
                    {step.instruction}
                  </Txt>
                  {settings.voiceGuide && audioMissing ? (
                    <Txt variant="small" className="mt-1.5" style={{ color: theme.accent }}>
                      Bu adımda ses kaydı yok; metni kendin oku.
                    </Txt>
                  ) : null}
                </View>
              </View>

              {step.okuma ? (
                <View className="mt-4 rounded-2xl p-3" style={{ backgroundColor: theme.fill }}>
                  <Txt variant="arabic">{step.okuma.arabic}</Txt>
                  {step.okuma.tekrar ? (
                    <Txt variant="accent" className="mt-1">
                      {step.okuma.tekrar} kez oku
                    </Txt>
                  ) : null}
                  <View className="mt-3">
                    <Karaoke words={words} index={word} />
                  </View>
                  <Txt variant="small" className="mt-3 italic">
                    Anlamı: {step.okuma.anlam}
                  </Txt>
                </View>
              ) : null}
            </GlassCard>
          </Animated.View>

          {/* Kontroller */}
          <View className="mt-4 flex-row items-center gap-2">
            <Button className="flex-1" variant="ghost" icon="play-back" label="Geri" onPress={back} disabled={index === 0} />
            <Button
              className="flex-1"
              variant="ghost"
              icon={paused ? 'play' : 'pause'}
              label={paused ? 'Devam' : 'Dur'}
              onPress={() => {
                if (!paused) pauseSound();
                else resumeSound();
                setPaused((p) => !p);
              }}
            />
            <Button className="flex-1" icon="play-forward" label="İleri" onPress={next} />
          </View>
          <View className="mt-3 flex-row items-center justify-between">
            <Pressable onPress={() => setAuto((a) => !a)} className="flex-row items-center">
              <Icon name={auto ? 'timer' : 'hand-left-outline'} size={16} color={theme.accent} />
              <Txt variant="small" className="ml-1.5">
                {auto ? 'Otomatik geçiş açık' : 'Manuel geçiş'}
              </Txt>
            </Pressable>
            <Pressable onPress={reset}>
              <Txt variant="small" style={{ color: theme.accent }}>
                Baştan başla
              </Txt>
            </Pressable>
          </View>
        </>
      )}
    </Screen>
  );
}
