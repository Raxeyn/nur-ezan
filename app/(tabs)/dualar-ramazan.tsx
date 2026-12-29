import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Chip } from '@/components/Chip';
import { EsmaCard } from '@/components/esma/EsmaCard';
import { GlassCard } from '@/components/GlassCard';
import { HolyDays } from '@/components/HolyDays';
import { Icon, type IconName } from '@/components/Icon';
import { PageHeader } from '@/components/PageHeader';
import { PlayButton } from '@/components/PlayButton';
import { QiblaCompass } from '@/components/QiblaCompass';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { Txt } from '@/components/Txt';
import { Zikirmatik } from '@/components/Zikirmatik';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { DUA_KATEGORILERI, DUALAR, duaOfDay, type Dua, type DuaKategori } from '@/data/dualar';
import { ramazanItemOfDay } from '@/data/ramazan';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { toggleSound } from '@/services/audioService';
import { toDate } from '@/services/prayerTimeService';

type Bolum = 'dualar' | 'zikir' | 'kible' | 'takvim';
const BOLUMLER: { id: Bolum; label: string }[] = [
  { id: 'dualar', label: 'Dualar' },
  { id: 'zikir', label: 'Zikir' },
  { id: 'kible', label: 'Kıble' },
  { id: 'takvim', label: 'Takvim' },
];
const KAT_ICON: Record<DuaKategori, IconName> = { sabah: 'sunrise', huzur: 'leaf-outline', sifa: 'heart-outline' };

function hms(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

function RamazanCard() {
  const { days, today } = usePrayer();
  const { settings } = useSettings();
  const theme = useTheme();
  const now = useNow(settings.liteMode ? 15000 : 1000);
  const item = ramazanItemOfDay(now);

  const target = useMemo(() => {
    if (!today) return null;
    const iftar = toDate(today.date, today.times.aksam);
    const sahurToday = toDate(today.date, today.times.imsak);
    if (now < sahurToday) return { label: 'Sahura (İmsak)', at: sahurToday };
    if (now < iftar) return { label: 'İftara', at: iftar };
    const tomorrow = days.find((d) => d.date > today.date);
    return tomorrow ? { label: 'Sahura (İmsak)', at: toDate(tomorrow.date, tomorrow.times.imsak) } : null;
  }, [today, days, now]);

  return (
    <GlassCard className="mb-4" highlight>
      <View className="flex-row items-center">
        <Icon name="moon-star" color={theme.accent} />
        <Txt className="ml-2 flex-1 font-semibold">Ramazan’ın {today?.hijri.day}. günü</Txt>
      </View>
      {target ? (
        <View className="mt-4 items-center">
          <Txt variant="muted">{target.label} kalan</Txt>
          <Txt allowFontScaling={false} style={{ fontSize: 42 / theme.fontScale, lineHeight: 52 / theme.fontScale, fontWeight: '700', color: theme.accent, fontVariant: ['tabular-nums'] }}>
            {hms(target.at.getTime() - now.getTime())}
          </Txt>
        </View>
      ) : null}
      {today ? (
        <View className="mt-3 flex-row gap-3">
          {(
            [
              ['Sahur (imsak)', today.times.imsak],
              ['İftar (akşam)', today.times.aksam],
            ] as const
          ).map(([label, time]) => (
            <View key={label} className="flex-1 items-center rounded-2xl py-3" style={{ backgroundColor: theme.fill }}>
              <Txt variant="small">{label}</Txt>
              <Txt className="text-lg font-bold">{time}</Txt>
            </View>
          ))}
        </View>
      ) : null}
      {item.arabic ? (
        <Txt variant="arabic" className="mt-3 text-xl">
          {item.arabic}
        </Txt>
      ) : null}
      <Txt className="mt-3">{item.text}</Txt>
      <Txt variant="small" className="mt-1" style={{ color: theme.accent }}>
        {item.type === 'hadis' ? 'Hadis · ' : ''}
        {item.ref}
      </Txt>
    </GlassCard>
  );
}

function DuaCard({ dua, today }: { dua: Dua; today?: boolean }) {
  const theme = useTheme();
  return (
    <GlassCard className="mt-3" highlight={today}>
      <View className="flex-row items-center">
        <Icon name={KAT_ICON[dua.kategori]} size={18} color={theme.accent} />
        <View className="ml-2.5 flex-1">
          <Txt className="font-semibold">{dua.baslik}</Txt>
          {today || dua.tekrar ? <Txt variant="small">{[today ? 'Günün duası' : '', dua.tekrar ? `${dua.tekrar} kez okunur` : ''].filter(Boolean).join(' · ')}</Txt> : null}
        </View>
        {dua.audioSource ? <PlayButton audioKey={`dua:${dua.id}`} label={dua.baslik} onPress={() => void toggleSound(dua.audioSource, { key: `dua:${dua.id}`, title: dua.baslik, artist: 'Taha · Dualar' })} /> : null}
      </View>
      <Txt variant="arabic" className="mt-2">
        {dua.arabic}
      </Txt>
      <Txt className="mt-2 italic" style={{ color: theme.accentSoft }}>
        {dua.okunus}
      </Txt>
      <Txt className="mt-2">{dua.anlam}</Txt>
      {dua.kaynak ? (
        <Txt variant="small" className="mt-2">
          {dua.kaynak}
        </Txt>
      ) : null}
    </GlassCard>
  );
}

function Dualar() {
  const { today } = usePrayer();
  const [kat, setKat] = useState<'tumu' | DuaKategori>('tumu');
  const daily = duaOfDay();
  const list = DUALAR.filter((d) => (kat === 'tumu' ? d.id !== daily.id : d.kategori === kat));
  return (
    <View className="mt-5">
      {today?.hijri.month === 9 ? <RamazanCard /> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}>
        {[{ id: 'tumu' as const, label: 'Tümü' }, ...DUA_KATEGORILERI].map((k) => (
          <Chip key={k.id} label={k.label} active={kat === k.id} onPress={() => setKat(k.id)} />
        ))}
      </ScrollView>
      {kat === 'tumu' ? <DuaCard dua={daily} today /> : null}
      {list.map((d) => (
        <DuaCard key={d.id} dua={d} />
      ))}
    </View>
  );
}

export default function DualarScreen() {
  const params = useLocalSearchParams<{ bolum?: string }>();
  const { today } = usePrayer();
  const [bolum, setBolum] = useState<Bolum>('dualar');
  // Başka sekmeye geçince pusula kaldırılır; sensör arka planda pil harcamaz
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  useEffect(() => {
    if (BOLUMLER.some((b) => b.id === params.bolum)) setBolum(params.bolum as Bolum);
  }, [params.bolum]);

  return (
    <Screen>
      <PageHeader title="Dualar" subtitle="Dua, Esmaül Hüsna, zikir, kıble ve mübarek günler" />
      <Segmented<Bolum> options={BOLUMLER} value={bolum} onChange={setBolum} />
      {bolum === 'dualar' ? <EsmaCard /> : null}
      {bolum === 'dualar' ? (
        <Dualar />
      ) : (
        <View className="mt-6">
          {bolum === 'zikir' ? (
            <Zikirmatik />
          ) : bolum === 'kible' ? (
            focused && <QiblaCompass />
          ) : (
            <GlassCard>
              <HolyDays hijri={today?.hijri} />
            </GlassCard>
          )}
        </View>
      )}
    </Screen>
  );
}
