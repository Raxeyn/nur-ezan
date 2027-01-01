import { Icon, type IconName } from '@/components/Icon';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
import { SettingRow } from '@/components/SettingRow';
import { Stepper } from '@/components/Stepper';
import { Txt } from '@/components/Txt';
import { PRAYER_ICONS } from '@/constants/prayers';
import { usePrayer } from '@/context/PrayerContext';
import { useTracker } from '@/context/TrackerContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { ymd } from '@/services/prayerTimeService';
import {
  addDays,
  hasStarted,
  isPrayed,
  KAZA_LABELS,
  KAZA_ORDER,
  kazaDays,
  kazaTotal,
  MARK_LABELS,
  NAMAZ_LABELS,
  prayedCount,
  streakOf,
  TRACKED,
  weekOf,
  type PrayerMark,
  type TrackedPrayer,
} from '@/services/prayerTracker';

type Tab = 'gunluk' | 'kaza';

const DAY_NAMES = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const DAY_FMT = new Intl.DateTimeFormat('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
const NUM = new Intl.NumberFormat('tr-TR');
const MARK_OPTIONS: { id: PrayerMark; icon: IconName; note: string }[] = [
  { id: 'kilindi', icon: 'checkmark-circle-outline', note: 'Vaktinde kıldım' },
  { id: 'cemaat', icon: 'people-outline', note: 'Camide ya da evde, cemaatle' },
  { id: 'kaza', icon: 'time-outline', note: 'Vakti geçtikten sonra kaza ettim' },
  { id: 'kilinmadi', icon: 'close-circle-outline', note: 'Kaza borcuma 1 ekle' },
  { id: 'muaf', icon: 'remove-circle-outline', note: 'Özel gün: borç yazılmaz, seri bozulmaz' },
];

const fmtDay = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return DAY_FMT.format(new Date(y, m - 1, d, 12));
};

export default function TakipScreen() {
  const theme = useTheme();
  const now = useNow(30000);
  const todayKey = ymd(now);
  const { tracker } = useTracker();
  const { bolum } = useLocalSearchParams<{ bolum?: string }>();
  const [tab, setTab] = useState<Tab>(bolum === 'kaza' ? 'kaza' : 'gunluk');
  useEffect(() => {
    if (bolum === 'kaza') setTab('kaza');
  }, [bolum]);
  const streak = streakOf(tracker, todayKey);

  return (
    <Screen>
      <PageHeader back title="Namaz Takibi" subtitle={`Bugün ${prayedCount(tracker.days[todayKey])}/5${streak > 0 ? ` · Seri ${streak} gün` : ''}`} />
      <Segmented<Tab>
        options={[
          { id: 'gunluk', label: 'Günlük' },
          { id: 'kaza', label: 'Kaza' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'gunluk' ? <Daily now={now} todayKey={todayKey} /> : <Kaza />}
      <GlassCard className="mt-4" dense>
        {tab === 'gunluk' ? (
          <SettingRow icon="stats-chart-outline" title="Raporum" subtitle="Aylık ve yıllık namaz raporun" onPress={() => router.push('/rapor')} />
        ) : (
          <SettingRow icon="calendar-outline" title="Kaza planı" subtitle="Borcun hangi gün biter, bugün kaç namaz?" onPress={() => router.push('/kaza-plani')} />
        )}
      </GlassCard>
      <Txt variant="small" className="mt-5 text-center" style={{ color: theme.textMuted }}>
        Kayıtlar yalnızca bu telefonda saklanır.
      </Txt>
    </Screen>
  );
}

function Daily({ now, todayKey }: { now: Date; todayKey: string }) {
  const theme = useTheme();
  const h = useHaptics();
  const { days } = usePrayer();
  const { tracker, mark } = useTracker();
  const [date, setDate] = useState(todayKey);
  const [menu, setMenu] = useState<TrackedPrayer | null>(null);

  // Gece yarısı geçince yeni güne dön
  useEffect(() => setDate(todayKey), [todayKey]);

  const times = days.find((d) => d.date === date);
  const marks = tracker.days[date];
  const week = weekOf(date);
  const nextWeek = addDays(week[0], 7);

  return (
    <>
      <GlassCard className="mt-4">
        <Txt variant="h2" className="mb-2">
          {date === todayKey ? 'Bugün' : fmtDay(date)}
        </Txt>
        <View style={{ gap: 8 }}>
          {TRACKED.map((p) => {
            const m = marks?.[p];
            const prayed = isPrayed(m);
            const open = hasStarted(date, p, times, now);
            const time = times?.times[p];
            const state = m ? MARK_LABELS[m] : open ? 'İşaretlenmedi' : 'Vakti girmedi';
            return (
              <Pressable
                key={p}
                disabled={!open}
                onPress={() => {
                  if (m && !prayed) {
                    setMenu(p);
                    return;
                  }
                  if (prayed) h.select();
                  else h.success();
                  mark(date, p, prayed ? null : 'kilindi');
                }}
                onLongPress={() => {
                  h.medium();
                  setMenu(p);
                }}
                className="flex-row items-center rounded-2xl py-2.5 pl-3 pr-2"
                style={{ backgroundColor: theme.fill, opacity: open ? 1 : 0.45 }}
                accessibilityRole="checkbox"
                accessibilityLabel={`${NAMAZ_LABELS[p]}, ${state}`}
                accessibilityState={{ checked: prayed, disabled: !open }}
              >
                <Icon name={PRAYER_ICONS[p] as IconName} size={20} color={theme.accent} />
                <View className="ml-3 flex-1">
                  <Txt className="text-base font-semibold">{NAMAZ_LABELS[p]}</Txt>
                  <Txt variant="small" style={{ color: prayed ? theme.accent : theme.textMuted }}>
                    {time ? `${time} · ` : ''}
                    {state}
                  </Txt>
                </View>
                {open ? (
                  <Pressable onPress={() => setMenu(p)} hitSlop={6} className="h-10 w-10 items-center justify-center" accessibilityRole="button" accessibilityLabel={`${NAMAZ_LABELS[p]} için diğer seçenekler`}>
                    <Icon name="ellipsis-horizontal" size={18} color={theme.textMuted} />
                  </Pressable>
                ) : null}
                <View
                  className="ml-1 h-8 w-8 items-center justify-center rounded-full"
                  style={{ backgroundColor: prayed ? theme.accent : 'transparent', borderWidth: 1.5, borderColor: prayed ? theme.accent : theme.fillStrong }}
                >
                  {prayed ? <Icon name={m === 'cemaat' ? 'people' : 'checkmark'} size={17} color={theme.onAccent} /> : m ? <Icon name={m === 'muaf' ? 'remove' : 'close'} size={17} color={theme.textMuted} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
        <Txt variant="small" className="mt-3 text-center">
          Dokun: kıldım · Basılı tut: diğer seçenekler
        </Txt>
      </GlassCard>

      <GlassCard className="mt-4">
        <View className="mb-3 flex-row items-center justify-between">
          <Pressable onPress={() => setDate(addDays(date, -7))} hitSlop={12} accessibilityRole="button" accessibilityLabel="Önceki hafta">
            <Icon name="chevron-back" size={20} color={theme.accent} />
          </Pressable>
          <Txt className="text-base font-semibold">{week.includes(todayKey) ? 'Bu hafta' : `${Number(week[0].slice(8))}.${week[0].slice(5, 7)} – ${Number(week[6].slice(8))}.${week[6].slice(5, 7)}`}</Txt>
          <Pressable
            onPress={() => setDate(addDays(date, 7) > todayKey ? todayKey : addDays(date, 7))}
            disabled={nextWeek > todayKey}
            hitSlop={12}
            style={{ opacity: nextWeek > todayKey ? 0.25 : 1 }}
            accessibilityRole="button"
            accessibilityLabel="Sonraki hafta"
          >
            <Icon name="chevron-forward" size={20} color={theme.accent} />
          </Pressable>
        </View>
        <View className="flex-row justify-between">
          {week.map((d, i) => {
            const n = prayedCount(tracker.days[d]);
            const full = n === 5;
            const future = d > todayKey;
            const selected = d === date;
            return (
              <Pressable
                key={d}
                disabled={future}
                onPress={() => {
                  h.select();
                  setDate(d);
                }}
                className="flex-1 items-center"
                style={{ opacity: future ? 0.4 : 1 }}
                accessibilityRole="button"
                accessibilityLabel={`${fmtDay(d)}, ${n}/5`}
                accessibilityState={{ selected, disabled: future }}
              >
                <Txt variant="small">{DAY_NAMES[i]}</Txt>
                <View
                  className="my-1 h-9 w-9 items-center justify-center rounded-full"
                  style={{ backgroundColor: full ? theme.accent : n > 0 ? theme.accent + '33' : 'transparent', borderWidth: selected ? 2 : 0, borderColor: full ? theme.text : theme.accent }}
                >
                  <Txt className="text-sm font-semibold" style={{ color: full ? theme.onAccent : theme.text }}>
                    {Number(d.slice(8))}
                  </Txt>
                </View>
                <Txt variant="small">{future ? ' ' : `${n}/5`}</Txt>
              </Pressable>
            );
          })}
        </View>
      </GlassCard>

      <MarkSheet
        title={menu ? `${NAMAZ_LABELS[menu]} · ${date === todayKey ? 'Bugün' : fmtDay(date)}` : ''}
        visible={menu !== null}
        current={menu ? marks?.[menu] : undefined}
        onClose={() => setMenu(null)}
        onPick={(m) => {
          if (menu) mark(date, menu, m);
          h.select();
          setMenu(null);
        }}
      />
    </>
  );
}

function MarkSheet({ visible, title, current, onPick, onClose }: { visible: boolean; title: string; current?: PrayerMark; onPick: (m: PrayerMark | null) => void; onClose: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable className="flex-1 justify-end" style={{ backgroundColor: 'rgba(0,0,0,0.55)' }} onPress={onClose} accessibilityLabel="Kapat">
        <Pressable className="rounded-t-3xl px-5 pt-5" style={{ backgroundColor: theme.gradient[1], borderTopWidth: 1, borderColor: theme.glassBorder, paddingBottom: insets.bottom + 16 }} onPress={() => {}}>
          <Txt variant="h2" className="mb-2">
            {title}
          </Txt>
          {MARK_OPTIONS.map((o) => (
            <Pressable key={o.id} onPress={() => onPick(o.id)} className="flex-row items-center py-3" accessibilityRole="button" accessibilityState={{ selected: current === o.id }}>
              <Icon name={o.icon} size={22} color={theme.accent} />
              <View className="ml-3 flex-1">
                <Txt className="text-base font-semibold">{MARK_LABELS[o.id]}</Txt>
                <Txt variant="small">{o.note}</Txt>
              </View>
              {current === o.id ? <Icon name="checkmark" size={20} color={theme.accent} /> : null}
            </Pressable>
          ))}
          {current ? <Button className="mt-2" variant="ghost" icon="trash-outline" label="İşareti kaldır" onPress={() => onPick(null)} /> : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Kaza() {
  const theme = useTheme();
  const h = useHaptics();
  const { tracker, changeKaza, prayKaza, addKaza, resetKaza } = useTracker();
  const [years, setYears] = useState(0);
  const [months, setMonths] = useState(0);
  const [vitir, setVitir] = useState(true);
  const total = kazaTotal(tracker);
  const all = total + tracker.kazaDone;
  const days = kazaDays(years, months);
  const added = days * (vitir ? 6 : 5);

  return (
    <>
      <GlassCard className="mt-4" highlight>
        <Txt variant="muted">Kalan kaza borcu</Txt>
        <Txt className="mt-1 font-bold" style={{ fontSize: 40, lineHeight: 48, fontVariant: ['tabular-nums'] }}>
          {NUM.format(total)}
        </Txt>
        <Txt variant="muted" className="mt-1">
          {total === 0 && tracker.kazaDone === 0
            ? 'Aşağıdan borcunu hesaplayabilir ya da + ile tek tek ekleyebilirsin.'
            : total === 0
              ? `Elhamdülillah, ${NUM.format(tracker.kazaDone)} kaza namazı kıldın.`
              : `Bugüne kadar ${NUM.format(tracker.kazaDone)} kaza kıldın. Her vakitle bir kaza kılarsan yaklaşık ${NUM.format(Math.ceil(Math.max(...KAZA_ORDER.map((k) => tracker.kaza[k]))))} günde biter.`}
        </Txt>
        {all > 0 ? (
          <View className="mt-3 h-2 overflow-hidden rounded-full" style={{ backgroundColor: theme.fillStrong }}>
            <View className="h-full rounded-full" style={{ width: `${(tracker.kazaDone / all) * 100}%`, backgroundColor: theme.accent }} />
          </View>
        ) : null}
      </GlassCard>

      <Section title="Vakitlere göre">
        {KAZA_ORDER.map((k, i) => {
          const n = tracker.kaza[k];
          return (
            <View key={k} className="flex-row items-center py-2.5" style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: theme.line }}>
              <View className="flex-1">
                <Txt className="text-base font-semibold">{KAZA_LABELS[k]}</Txt>
                <Txt variant="small" style={{ fontVariant: ['tabular-nums'] }}>
                  {NUM.format(n)} borç
                </Txt>
              </View>
              {([-1, 1] as const).map((delta) => (
                <Pressable
                  key={delta}
                  disabled={delta < 0 && n === 0}
                  onPress={() => {
                    h.select();
                    changeKaza(k, delta);
                  }}
                  hitSlop={4}
                  className="mr-2 h-10 w-10 items-center justify-center rounded-full"
                  style={{ backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder, opacity: delta < 0 && n === 0 ? 0.35 : 1 }}
                  accessibilityRole="button"
                  accessibilityLabel={`${KAZA_LABELS[k]} borcunu ${delta > 0 ? 'artır' : 'azalt'}`}
                >
                  <Icon name={delta > 0 ? 'add' : 'remove'} size={18} color={theme.text} />
                </Pressable>
              ))}
              <Pressable
                disabled={n === 0}
                onPress={() => {
                  h.success();
                  prayKaza(k);
                }}
                className="h-10 flex-row items-center rounded-full px-3"
                style={{ backgroundColor: theme.accent, opacity: n === 0 ? 0.35 : 1 }}
                accessibilityRole="button"
                accessibilityLabel={`${KAZA_LABELS[k]} kazası kıldım`}
              >
                <Icon name="checkmark" size={16} color={theme.onAccent} />
                <Txt className="ml-1 text-sm font-semibold" style={{ color: theme.onAccent }}>
                  Kıldım
                </Txt>
              </Pressable>
            </View>
          );
        })}
      </Section>

      <Section title="Kaza borcu hesapla" hint="Yaklaşık bir hesaptır (yıl 365, ay 30 gün). Kesin sayıyı ve özel durumları bir hocaya danışabilirsin.">
        <Txt variant="muted" className="mb-3">
          Namaz kılmadığın toplam süreyi gir.
        </Txt>
        <Txt variant="small" className="mb-1">
          Yıl
        </Txt>
        <Stepper value={years} min={0} max={80} step={1} unit=" yıl" onChange={setYears} />
        <Txt variant="small" className="mb-1 mt-3">
          Ay
        </Txt>
        <Stepper value={months} min={0} max={11} step={1} unit=" ay" onChange={setMonths} />
        <View className="mt-4 flex-row items-center justify-between">
          <Txt className="flex-1 pr-3">Vitir namazını da ekle</Txt>
          <Switch value={vitir} onValueChange={setVitir} trackColor={{ true: theme.accent, false: theme.fillStrong }} thumbColor="#fff" />
        </View>
        <Button
          className="mt-4"
          icon="calculator-outline"
          disabled={days === 0}
          label={days === 0 ? 'Süre seç' : `Borcuma ${NUM.format(added)} namaz ekle`}
          onPress={() => {
            addKaza(days, vitir);
            setYears(0);
            setMonths(0);
            h.success();
          }}
        />
        {total > 0 ? (
          <Button
            className="mt-2"
            variant="ghost"
            icon="refresh"
            label="Borcu sıfırla"
            onPress={() =>
              Alert.alert('Kaza borcu sıfırlansın mı?', `${NUM.format(total)} namazlık borç kaydı silinecek. Bu işlem geri alınamaz.`, [
                { text: 'Vazgeç', style: 'cancel' },
                { text: 'Sıfırla', style: 'destructive', onPress: resetKaza },
              ])
            }
          />
        ) : null}
      </Section>
    </>
  );
}
