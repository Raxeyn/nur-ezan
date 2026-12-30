import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { GlassCard } from '@/components/GlassCard';
import { PremiumGate } from '@/components/PremiumGate';
import { Section } from '@/components/Section';
import { Stepper } from '@/components/Stepper';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { useHaptics } from '@/hooks/useHaptics';
import { useStored } from '@/hooks/useStored';
import { useTheme } from '@/hooks/useTheme';
import { ymd } from '@/services/prayerTimeService';
import { hatimStatus, MUSHAF_PAGES, newHatim, normalizeHatim, percent, setHatimPage } from '@/services/plans';
import { addDays } from '@/services/prayerTracker';
import { getMushaf, juzOf, pageStart, setMushaf } from '@/services/quranService';
import { KEYS } from '@/services/storage';

const DURATIONS = [30, 60, 90, 180, 365];
const DATE = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
const fmt = (d: string) => DATE.format(new Date(`${d}T12:00:00`));

export default function HatimScreen() {
  return (
    <SubScreen title="Hatim planı" subtitle="Az ama devamlı. Bir gün aksarsa kalan sayfalar günlere yeniden bölünür." back="Geri">
      <PremiumGate feature="hatim" pitch="Hatmini hangi güne kadar bitirmek istediğini söyle; her gün okuyacağın sayfaları Taha hesaplasın.">
        <Hatim />
      </PremiumGate>
    </SubScreen>
  );
}

function Hatim() {
  const theme = useTheme();
  const h = useHaptics();
  const today = ymd(new Date());
  const [plan, save] = useStored(KEYS.hatim, normalizeHatim);
  const [days, setDays] = useState(30);

  if (plan === undefined) return null;

  if (!plan || plan.page >= MUSHAF_PAGES) {
    return (
      <>
        {plan ? (
          <GlassCard className="mt-6" highlight>
            <Txt variant="h2">Hatmin mübarek olsun</Txt>
            <Txt variant="muted" className="mt-1">
              {plan.done > 1 ? `Bu ${plan.done}. hatmin. ` : ''}Allah kabul etsin. Hazır olunca yenisine başlayabilirsin.
            </Txt>
          </GlassCard>
        ) : null}
        <Section title="Kaç günde bitirmek istersin?">
          <View className="flex-row flex-wrap gap-2">
            {DURATIONS.map((d) => (
              <Chip key={d} label={d === 365 ? '1 yıl' : `${d} gün`} active={days === d} onPress={() => setDays(d)} />
            ))}
          </View>
          <View className="mt-5">
            <Stepper value={days} min={7} max={730} step={1} unit=" gün" onChange={setDays} />
          </View>
          <Txt className="mt-5 text-center font-semibold">Günde yaklaşık {Math.ceil(MUSHAF_PAGES / days)} sayfa</Txt>
          <Txt variant="small" className="mt-1 text-center">
            Bitiş: {fmt(addDays(today, days - 1))}
          </Txt>
          <Button
            className="mt-5"
            label="Hatme başla"
            onPress={() => {
              h.success();
              save(newHatim(today, days, plan?.done ?? 0));
            }}
          />
        </Section>
      </>
    );
  }

  const s = hatimStatus(plan, today);
  const go = (page: number) => save(setHatimPage(plan, today, page));
  const openMushaf = async () => {
    await setMushaf({ ...(await getMushaf()), page: Math.min(MUSHAF_PAGES, plan.page + 1) });
    router.push('/mushaf');
  };

  return (
    <>
      <GlassCard className="mt-6" highlight>
        <Txt variant="muted">{s.left ? 'Bugün okunacak' : 'Bugünkü payın tamam'}</Txt>
        <Txt className="mt-1 font-bold" style={{ fontSize: 34, lineHeight: 42, color: theme.accent }}>
          {s.left ? (s.left === 1 ? `${s.goalPage}. sayfa` : `${plan.page + 1} – ${s.goalPage}. sayfa`) : 'Allah kabul etsin'}
        </Txt>
        <Txt variant="muted" className="mt-1">
          {s.left ? `${s.goal} sayfanın ${s.read} tanesi okundu · ${juzOf(pageStart(plan.page + 1))}. cüz` : `Yarın ${plan.page + 1}. sayfadan devam edeceksin.`}
        </Txt>
        <Button className="mt-4" icon="book-outline" label="Kaldığım sayfayı aç" onPress={() => void openMushaf()} />
        {s.left ? (
          <Button
            className="mt-2"
            variant="ghost"
            icon="checkmark"
            label="Bugünkü payımı okudum"
            onPress={() => {
              h.success();
              go(s.goalPage);
            }}
          />
        ) : null}
      </GlassCard>

      <Section title="Kaldığım sayfa">
        <Stepper value={plan.page} min={0} max={MUSHAF_PAGES} step={1} unit={` / ${MUSHAF_PAGES}`} onChange={go} />
        <View className="mt-5 h-2.5 overflow-hidden rounded-full" style={{ backgroundColor: theme.fillStrong }}>
          <View className="h-full rounded-full" style={{ width: `${s.ratio * 100}%`, backgroundColor: theme.accent }} />
        </View>
        <Txt variant="muted" className="mt-3">
          Hatmin %{percent(plan.page, MUSHAF_PAGES)} tamam. {s.late ? 'Hedef gün geçti; kalan sayfalar bugüne yazıldı.' : `Hedef: ${fmt(plan.target)}, ${s.daysLeft} gün var.`}
          {s.behind && !s.late ? ` Plandan ${s.behind} sayfa geridesin, günlük pay buna göre ayarlandı.` : ''}
        </Txt>
      </Section>

      <Button
        className="mt-6"
        variant="ghost"
        icon="refresh"
        label="Planı değiştir"
        onPress={() =>
          Alert.alert('Yeni bir bitiş günü seç', 'Kaldığın sayfa korunur.', [
            { text: 'Vazgeç', style: 'cancel' },
            { text: '1 ay sonra', onPress: () => save({ ...plan, start: today, target: addDays(today, 29) }) },
            { text: 'Baştan başla', style: 'destructive', onPress: () => save(null) },
          ])
        }
      />
    </>
  );
}
