import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { GlassCard } from '@/components/GlassCard';
import { QiblaCompass } from '@/components/QiblaCompass';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { Txt } from '@/components/Txt';
import { Zikirmatik } from '@/components/Zikirmatik';
import { usePrayer } from '@/context/PrayerContext';
import { DUA_KATEGORILERI, DUALAR, type Dua, type DuaKategori } from '@/data/dualar';
import { ramazanItemOfDay } from '@/data/ramazan';
import { useNow } from '@/hooks/useNow';
import { useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/hooks/useTheme';
import { playSound, stopSound } from '@/services/audioService';
import { daysUntil, getUpcomingEvents, type ReligiousEvent } from '@/services/eventsService';
import { toDate, ymd } from '@/services/prayerTimeService';

const DATE_FMT = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' });

function hms(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

function RamazanCard({ events }: { events: ReligiousEvent[] }) {
  const { days, today } = usePrayer();
  const { settings } = useSettings();
  const theme = useTheme();
  const now = useNow(settings.liteMode ? 15000 : 1000);
  const item = ramazanItemOfDay(now);
  const isRamazan = today?.hijri.month === 9;

  const target = useMemo(() => {
    if (!today) return null;
    const iftar = toDate(today.date, today.times.aksam);
    const sahurToday = toDate(today.date, today.times.imsak);
    if (now < sahurToday) return { label: 'Sahura (İmsak)', at: sahurToday };
    if (now < iftar) return { label: 'İftara', at: iftar };
    const tomorrow = days.find((d) => d.date > today.date);
    return tomorrow ? { label: 'Sahura (İmsak)', at: toDate(tomorrow.date, tomorrow.times.imsak) } : null;
  }, [today, days, now]);

  const ramazanEvent = events.find((e) => e.id.startsWith('ramazan-1') || e.name === 'Ramazan Başlangıcı');

  return (
    <GlassCard highlight>
      <View className="flex-row items-center justify-between">
        <Txt variant="accent">RAMAZAN ÖZEL</Txt>
        {isRamazan && today ? <Txt variant="small">Ramazan’ın {today.hijri.day}. günü</Txt> : null}
      </View>
      {isRamazan && target ? (
        <View className="mt-3 items-center">
          <Txt variant="muted">{target.label} kalan</Txt>
          <Txt className="text-5xl font-bold" style={{ fontVariant: ['tabular-nums'] }}>
            {hms(target.at.getTime() - now.getTime())}
          </Txt>
        </View>
      ) : (
        <View className="mt-3 items-center">
          <Txt className="text-4xl">🌙</Txt>
          <Txt className="mt-1 text-lg font-semibold">
            {ramazanEvent ? `Ramazan’a ${daysUntil(ramazanEvent.date)} gün` : 'Ramazan yaklaşıyor'}
          </Txt>
          {ramazanEvent ? <Txt variant="small">{DATE_FMT.format(toDate(ramazanEvent.date, '00:00'))} (tahmini)</Txt> : null}
        </View>
      )}
      {today ? (
        <View className="mt-4 flex-row gap-3">
          <View className="flex-1 items-center rounded-2xl py-3" style={{ backgroundColor: 'rgba(0,0,0,0.18)' }}>
            <Ionicons name="moon-outline" size={16} color={theme.accent} />
            <Txt variant="small" className="mt-1">Sahur (İmsak)</Txt>
            <Txt className="text-lg font-bold">{today.times.imsak}</Txt>
          </View>
          <View className="flex-1 items-center rounded-2xl py-3" style={{ backgroundColor: 'rgba(0,0,0,0.18)' }}>
            <Ionicons name="restaurant-outline" size={16} color={theme.accent} />
            <Txt variant="small" className="mt-1">İftar (Akşam)</Txt>
            <Txt className="text-lg font-bold">{today.times.aksam}</Txt>
          </View>
        </View>
      ) : null}
      <View className="mt-4 rounded-2xl p-3" style={{ backgroundColor: 'rgba(0,0,0,0.18)' }}>
        <Txt variant="small" style={{ color: theme.accent }}>
          Günün {item.type === 'ayet' ? 'Ayeti' : 'Hadisi'}
        </Txt>
        {item.arabic ? (
          <Txt variant="arabic" className="mt-2 text-xl">
            {item.arabic}
          </Txt>
        ) : null}
        <Txt className="mt-2 italic">“{item.text}”</Txt>
        <Txt variant="small" className="mt-1">
          {item.ref}
        </Txt>
      </View>
    </GlassCard>
  );
}

function DualarSection() {
  const theme = useTheme();
  const [kat, setKat] = useState<DuaKategori>('sabah');
  const [open, setOpen] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [missingId, setMissingId] = useState<string | null>(null);
  const list = DUALAR.filter((d) => d.kategori === kat);

  useEffect(() => () => stopSound(), []);

  const togglePlay = async (d: Dua) => {
    if (playingId === d.id) {
      stopSound();
      setPlayingId(null);
      return;
    }
    setMissingId(null);
    const res = await playSound(d.audioSource, {
      title: d.baslik,
      artist: d.kaynak ?? 'NÛR Dualar',
      album: 'Dualar & Ramazan',
    });
    if (!res.ok) {
      setPlayingId(null);
      setMissingId(d.id);
      return;
    }
    setPlayingId(d.id);
  };

  return (
    <View>
      <Txt variant="h2" className="mb-3">
        Dualar
      </Txt>
      <Segmented<DuaKategori> options={DUA_KATEGORILERI.map((k) => ({ id: k.id, label: k.label }))} value={kat} onChange={setKat} />
      {list.map((d) => {
        const isOpen = open === d.id;
        const isPlaying = playingId === d.id;
        return (
          <Pressable key={d.id} onPress={() => setOpen(isOpen ? null : d.id)}>
            <GlassCard className="mt-3">
              <View className="flex-row items-center justify-between">
                <Txt className="flex-1 font-semibold">{d.baslik}</Txt>
                {d.tekrar ? <Txt variant="small" className="mr-2">{d.tekrar}×</Txt> : null}
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    void togglePlay(d);
                  }}
                  hitSlop={10}
                  className="mr-3"
                >
                  <Ionicons name={isPlaying ? 'stop-circle' : 'play-circle'} size={26} color={d.audioSource ? theme.accent : theme.textMuted} />
                </Pressable>
                <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={theme.textMuted} />
              </View>
              {missingId === d.id ? (
                <Txt variant="small" className="mt-1" style={{ color: theme.accent }}>
                  Ses dosyası bekleniyor ({d.audioFile})
                </Txt>
              ) : null}
              <Txt variant="arabic" className="mt-2 text-xl" numberOfLines={isOpen ? undefined : 1}>
                {d.arabic}
              </Txt>
              {isOpen ? (
                <>
                  <Txt className="mt-2 font-medium" style={{ color: theme.accentSoft }}>
                    {d.okunus}
                  </Txt>
                  <Txt variant="muted" className="mt-2">
                    {d.anlam}
                  </Txt>
                  {d.kaynak ? (
                    <Txt variant="small" className="mt-1">
                      {d.kaynak}
                    </Txt>
                  ) : null}
                </>
              ) : null}
            </GlassCard>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function DualarRamazanScreen() {
  const { today } = usePrayer();
  const theme = useTheme();
  const [events, setEvents] = useState<ReligiousEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const hijriYear = today?.hijri.year;

  useEffect(() => {
    let alive = true;
    getUpcomingEvents(hijriYear)
      .then((e) => alive && setEvents(e))
      .finally(() => alive && setEventsLoading(false));
    return () => {
      alive = false;
    };
  }, [hijriYear]);

  const todayKey = ymd(new Date());

  return (
    <Screen>
      <Txt variant="title">Dualar & Ramazan</Txt>
      <Txt variant="muted" className="mb-4 mt-1">
        Kalbe dokunan kısa dualar, zikir ve mübarek günler.
      </Txt>

      <RamazanCard events={events} />

      <View className="mt-6">
        <DualarSection />
      </View>

      <View className="mt-6">
        <Zikirmatik />
      </View>

      <View className="mt-6">
        <QiblaCompass />
      </View>

      <View className="mt-6">
        <Txt variant="h2" className="mb-3">
          Yaklaşan Mübarek Günler
        </Txt>
        <GlassCard>
          {events.length === 0 ? (
            <Txt variant="muted">{eventsLoading ? 'Takvim yükleniyor…' : 'Takvim için bir kez internet bağlantısı gerekiyor.'}</Txt>
          ) : (
            events.slice(0, 8).map((e, i) => {
              const d = daysUntil(e.date);
              const icon = e.kind === 'bayram' ? 'gift-outline' : e.kind === 'kandil' ? 'flame-outline' : e.kind === 'ramazan' ? 'moon-outline' : 'calendar-outline';
              return (
                <View key={e.id} className="flex-row items-center py-2.5" style={{ borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,0.05)' }}>
                  <Ionicons name={icon} size={18} color={theme.accent} />
                  <View className="ml-3 flex-1">
                    <Txt className="font-medium">{e.name}</Txt>
                    <Txt variant="small">{DATE_FMT.format(toDate(e.date, '00:00'))}</Txt>
                  </View>
                  <Txt variant="accent">{e.date === todayKey ? 'Bugün' : d === 1 ? 'Yarın' : `${d} gün`}</Txt>
                </View>
              );
            })
          )}
          <Txt variant="small" className="mt-2">
            Tarihler hicrî takvimden hesaplanır ve ±1 gün farklılık gösterebilir; kesin tarih için Diyanet takvimini esas alın.
          </Txt>
        </GlassCard>
      </View>
    </Screen>
  );
}
