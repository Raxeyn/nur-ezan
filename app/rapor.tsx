import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { GlassCard } from '@/components/GlassCard';
import { Icon } from '@/components/Icon';
import { PremiumGate } from '@/components/PremiumGate';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
import { StateView } from '@/components/StateView';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { useTracker } from '@/context/TrackerContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { ymd } from '@/services/prayerTimeService';
import { bestStreak, firstDay, percent, reportOf } from '@/services/plans';
import { NAMAZ_LABELS, prayedCount, TRACKED } from '@/services/prayerTracker';

type Period = 'ay' | 'yil';
const MONTH = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' });
const SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const DAYS = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];
const pad = (n: number) => String(n).padStart(2, '0');

function Bar({ label, value, note }: { label: string; value: number; note: string }) {
  const theme = useTheme();
  return (
    <View className="flex-row items-center py-2" accessible accessibilityLabel={`${label}: ${note}`}>
      <Txt className="font-semibold" style={{ width: 62 }}>
        {label}
      </Txt>
      <View className="mx-3 h-2.5 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: theme.fillStrong }}>
        <View className="h-full rounded-full" style={{ width: `${value}%`, backgroundColor: theme.accent }} />
      </View>
      <Txt variant="small" style={{ minWidth: 44, textAlign: 'right', fontVariant: ['tabular-nums'] }}>
        {note}
      </Txt>
    </View>
  );
}

function Arrow({ back, onPress, disabled }: { back?: boolean; onPress: () => void; disabled: boolean }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={8} className="h-10 w-10 items-center justify-center" style={{ opacity: disabled ? 0.25 : 1 }} accessibilityRole="button" accessibilityLabel={back ? 'Önceki' : 'Sonraki'}>
      <Icon name={back ? 'chevron-back' : 'chevron-forward'} size={22} color={theme.accent} />
    </Pressable>
  );
}

export default function RaporScreen() {
  return (
    <SubScreen title="Raporum" subtitle="Namaz takibinden hesaplanır, telefonundan çıkmaz." back="Geri">
      <PremiumGate feature="rapor" pitch="Hangi vakitte güçlüsün, hangisi zorluyor? Raporum namazlarını ay ay ve yıl yıl gösterir.">
        <Report />
      </PremiumGate>
    </SubScreen>
  );
}

function Report() {
  const theme = useTheme();
  const h = useHaptics();
  const { tracker } = useTracker();
  const today = ymd(new Date());
  const [period, setPeriod] = useState<Period>('ay');
  const [cursor, setCursor] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) }));
  const first = firstDay(tracker);

  const { y, m } = cursor;
  const count = new Date(y, m, 0).getDate();
  const from = period === 'ay' ? `${y}-${pad(m)}-01` : `${y}-01-01`;
  const to = period === 'ay' ? `${y}-${pad(m)}-${pad(count)}` : `${y}-12-31`;
  const r = useMemo(() => reportOf(tracker, from, to, today), [tracker, from, to, today]);
  const best = useMemo(() => bestStreak(tracker), [tracker]);

  if (!first) {
    return <StateView kind="empty" icon="stats-chart-outline" title="Henüz kayıt yok" message="Takip sekmesinde kıldığın vakitleri işaretledikçe raporun burada oluşur." />;
  }

  const move = (d: number) => {
    h.select();
    const next = period === 'ay' ? new Date(y, m - 1 + d, 1) : new Date(y + d, m - 1, 1);
    setCursor({ y: next.getFullYear(), m: next.getMonth() + 1 });
  };
  const rate = percent(r.prayed, r.expected);
  const rows = TRACKED.map((p) => ({ p, v: percent(r.byPrayer[p].prayed, r.byPrayer[p].expected), n: r.byPrayer[p].expected })).filter((x) => x.n > 0);
  const weak = rows.length ? rows.reduce((a, b) => (b.v < a.v ? b : a)) : null;
  const strong = rows.length ? rows.reduce((a, b) => (b.v > a.v ? b : a)) : null;
  const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;

  return (
    <>
      <View className="mt-5">
        <Segmented<Period>
          options={[
            { id: 'ay', label: 'Ay' },
            { id: 'yil', label: 'Yıl' },
          ]}
          value={period}
          onChange={setPeriod}
        />
      </View>
      <View className="mb-1 mt-5 flex-row items-center justify-between">
        <Arrow back onPress={() => move(-1)} disabled={from <= first} />
        <Txt variant="h2">{period === 'ay' ? MONTH.format(new Date(y, m - 1, 1)) : String(y)}</Txt>
        <Arrow onPress={() => move(1)} disabled={to >= today} />
      </View>

      {r.expected === 0 ? (
        <StateView kind="empty" icon="calendar-outline" title="Bu dönemde kayıt yok" />
      ) : (
        <>
          <GlassCard highlight>
            <View className="flex-row items-end">
              <Txt style={{ fontSize: 56, lineHeight: 62, fontWeight: '800', color: theme.accent, fontVariant: ['tabular-nums'] }}>%{rate}</Txt>
              <Txt variant="muted" className="mb-2 ml-3 flex-1">
                {r.expected} vaktin {r.prayed} tanesini kıldın
              </Txt>
            </View>
            <View className="mt-4 flex-row">
              {[
                [String(r.fullDays), 'tam gün'],
                [String(r.jamaah), 'cemaatle'],
                [String(best), 'en uzun seri'],
              ].map(([n, label]) => (
                <View key={label} className="flex-1">
                  <Txt className="text-xl font-bold" style={{ fontVariant: ['tabular-nums'] }}>
                    {n}
                  </Txt>
                  <Txt variant="small">{label}</Txt>
                </View>
              ))}
            </View>
          </GlassCard>

          <Section title={period === 'ay' ? 'Gün gün' : 'Ay ay'}>
            {period === 'ay' ? (
              <View className="flex-row flex-wrap">
                {DAYS.map((d) => (
                  <Txt key={d} variant="small" className="mb-1 text-center" style={{ width: `${100 / 7}%` }}>
                    {d}
                  </Txt>
                ))}
                {Array.from({ length: lead }, (_, i) => (
                  <View key={`b${i}`} style={{ width: `${100 / 7}%` }} />
                ))}
                {Array.from({ length: count }, (_, i) => {
                  const d = `${y}-${pad(m)}-${pad(i + 1)}`;
                  const n = prayedCount(tracker.days[d]);
                  const out = d > today || d < first;
                  return (
                    <View key={d} className="items-center py-1" style={{ width: `${100 / 7}%`, opacity: out ? 0.3 : 1 }} accessible accessibilityLabel={`${i + 1}: ${n}/5`}>
                      <View
                        className="h-9 w-9 items-center justify-center rounded-xl"
                        style={{ backgroundColor: n ? theme.accent + ['', '30', '50', '78', 'A8', 'FF'][n] : theme.fill, borderWidth: d === today ? 2 : 0, borderColor: theme.text }}
                      >
                        <Txt className="text-sm font-semibold" style={{ color: n === 5 ? theme.onAccent : theme.text }}>
                          {i + 1}
                        </Txt>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <View className="flex-row items-end" style={{ height: 160 }}>
                {SHORT.map((label, i) => {
                  const mr = reportOf(tracker, `${y}-${pad(i + 1)}-01`, `${y}-${pad(i + 1)}-31`, today);
                  const v = percent(mr.prayed, mr.expected);
                  return (
                    <View key={label} className="flex-1 items-center" accessible accessibilityLabel={`${label}: ${mr.expected ? `yüzde ${v}` : 'kayıt yok'}`}>
                      <View className="w-3 justify-end overflow-hidden rounded-full" style={{ height: 130, backgroundColor: theme.fill }}>
                        <View className="rounded-full" style={{ height: `${v}%`, backgroundColor: theme.accent }} />
                      </View>
                      <Txt className="mt-1.5" style={{ fontSize: 10, color: theme.textMuted }} numberOfLines={1}>
                        {label}
                      </Txt>
                    </View>
                  );
                })}
              </View>
            )}
          </Section>

          <Section title="Vakitlere göre">
            {rows.map((x) => (
              <Bar key={x.p} label={NAMAZ_LABELS[x.p]} value={x.v} note={`%${x.v}`} />
            ))}
            {weak && strong && weak.v < strong.v ? (
              <Txt variant="muted" className="mt-3">
                En düzenli vaktin {NAMAZ_LABELS[strong.p]}. {NAMAZ_LABELS[weak.p]} için bir ön uyarı açmak işini kolaylaştırabilir.
              </Txt>
            ) : null}
          </Section>
          {r.kaza ? (
            <Txt variant="small" className="ml-1 mt-4">
              Bunların {r.kaza} tanesini kaza ederek tamamladın.
            </Txt>
          ) : null}
        </>
      )}
    </>
  );
}
