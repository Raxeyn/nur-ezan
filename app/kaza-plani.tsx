import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { GlassCard } from '@/components/GlassCard';
import { PremiumGate } from '@/components/PremiumGate';
import { Section } from '@/components/Section';
import { StateView } from '@/components/StateView';
import { Stepper } from '@/components/Stepper';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { useTracker } from '@/context/TrackerContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useStored } from '@/hooks/useStored';
import { useTheme } from '@/hooks/useTheme';
import { ymd } from '@/services/prayerTimeService';
import { kazaPlanStatus, normalizeKazaPlan } from '@/services/plans';
import { addDays, KAZA_LABELS, KAZA_ORDER, kazaTotal } from '@/services/prayerTracker';
import { KEYS } from '@/services/storage';
import { router } from 'expo-router';

const DATE = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
const NUM = new Intl.NumberFormat('tr-TR');
const fmt = (d: string) => DATE.format(new Date(`${d}T12:00:00`));

export default function KazaPlaniScreen() {
  return (
    <SubScreen title="Kaza planı" subtitle="Her gün birkaç namazla borcun ne zaman biter, gör." back="Geri">
      <PremiumGate feature="kazaPlani" pitch="Günde kaç kaza kılacağını seç; borcunun hangi gün biteceğini ve bugünkü payını Taha göstersin.">
        <Plan />
      </PremiumGate>
    </SubScreen>
  );
}

function Plan() {
  const theme = useTheme();
  const h = useHaptics();
  const today = ymd(new Date());
  const { tracker, prayKaza } = useTracker();
  const [plan, save] = useStored(KEYS.kazaPlan, normalizeKazaPlan);
  const [perDay, setPerDay] = useState(5);
  const [editing, setEditing] = useState(false);
  const total = kazaTotal(tracker);

  if (plan === undefined) return null;
  if (total === 0) {
    return (
      <StateView
        kind="empty"
        icon="checkmark-circle-outline"
        title={tracker.kazaDone ? 'Kaza borcun kalmadı' : 'Kayıtlı kaza borcun yok'}
        message={tracker.kazaDone ? `Elhamdülillah, ${NUM.format(tracker.kazaDone)} kaza namazı kıldın.` : 'Önce Takip sekmesindeki Kaza bölümünden borcunu ekle.'}
      />
    );
  }

  if (!plan || editing) {
    const days = Math.ceil(total / perDay);
    return (
      <Section title="Günde kaç kaza kılabilirsin?">
        <View className="flex-row flex-wrap gap-2">
          {[1, 3, 5, 6, 12].map((n) => (
            <Chip key={n} label={n === 6 ? '6 (bir günlük)' : String(n)} active={perDay === n} onPress={() => setPerDay(n)} />
          ))}
        </View>
        <View className="mt-5">
          <Stepper value={perDay} min={1} max={60} step={1} unit=" namaz" onChange={setPerDay} />
        </View>
        <Txt className="mt-5 text-center font-semibold">{fmt(addDays(today, days - 1))} günü biter</Txt>
        <Txt variant="small" className="mt-1 text-center">
          {NUM.format(total)} namaz, {NUM.format(days)} gün
        </Txt>
        <Button
          className="mt-5"
          label={plan ? 'Planı güncelle' : 'Plana başla'}
          onPress={() => {
            h.success();
            save({ start: today, perDay, base: tracker.kazaDone });
            setEditing(false);
          }}
        />
        {plan ? <Button className="mt-2" variant="ghost" label="Vazgeç" onPress={() => setEditing(false)} /> : null}
      </Section>
    );
  }

  const s = kazaPlanStatus(plan, tracker, today);
  return (
    <>
      <GlassCard className="mt-6" highlight>
        <Txt variant="muted">Borcun bu günde biter</Txt>
        <Txt className="mt-1 font-bold" style={{ fontSize: 30, lineHeight: 38, color: theme.accent }}>
          {s.finish ? fmt(s.finish) : ''}
        </Txt>
        <Txt variant="muted" className="mt-1">
          Günde {plan.perDay} kaza ile {NUM.format(s.days)} gün. Kalan {NUM.format(s.left)}.
        </Txt>
        <View className="mt-4 h-2.5 overflow-hidden rounded-full" style={{ backgroundColor: theme.fillStrong }}>
          <View className="h-full rounded-full" style={{ width: `${(s.done / (s.done + s.left)) * 100}%`, backgroundColor: theme.accent }} />
        </View>
      </GlassCard>

      <Section title={s.todayLeft ? `Bugün için ${NUM.format(s.todayLeft)} kaza kaldı` : 'Bugünkü payın tamam'}>
        <Txt variant="muted" className="mb-3">
          {s.todayLeft > plan.perDay ? 'Önceki günlerden kalanlar da eklendi. ' : s.ahead ? `Plandan ${NUM.format(s.ahead)} namaz öndesin. ` : ''}
          Kıldığın kazaya dokun, borcundan düşer.
        </Txt>
        <View className="flex-row flex-wrap gap-2">
          {KAZA_ORDER.filter((k) => tracker.kaza[k] > 0).map((k) => (
            <Button
              key={k}
              variant="ghost"
              icon="checkmark"
              label={`${KAZA_LABELS[k]} (${NUM.format(tracker.kaza[k])})`}
              onPress={() => {
                h.success();
                prayKaza(k);
              }}
            />
          ))}
        </View>
      </Section>
      <Button
        className="mt-6"
        variant="ghost"
        icon="options-outline"
        label="Günlük sayıyı değiştir"
        onPress={() => {
          setPerDay(plan.perDay);
          setEditing(true);
        }}
      />
      <Button className="mt-2" variant="ghost" label="Borcu düzenle" onPress={() => router.navigate({ pathname: '/takip', params: { bolum: 'kaza' } })} />
    </>
  );
}
