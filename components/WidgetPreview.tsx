import { LinearGradient } from 'expo-linear-gradient';
import { View, Text } from 'react-native';
import { PRAYER_LABELS, PRAYER_ORDER } from '@/constants/prayers';
import { usePrayer } from '@/context/PrayerContext';
import { useNow } from '@/hooks/useNow';
import { flattenMoments, ymd } from '@/services/prayerTimeService';
import type { Settings } from '@/services/settings';
import { widgetAccent } from '@/services/widgetService';
import { resolveWidgetStyle, rgba } from '@/services/widgetStyle';

const pad = (n: number) => String(n).padStart(2, '0');
const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
};

/**
 * Widget Düzenleme ekranındaki canlı önizleme: native widget ile aynı düzen, renk, saydamlık ve yazı ölçeği
 * (NurWidgetStyle.java / nur_widget_prayer*.xml'in birebir karşılığı). Duvar kâğıdı simgeseldir; saydamlığı göstermek içindir.
 */
export function WidgetPreview({ settings }: { settings: Settings }) {
  const { days, today, location } = usePrayer();
  const now = useNow(1000);
  const st = resolveWidgetStyle(settings.widget, widgetAccent(settings));
  const wide = st.layout === 'wide';
  const showAll = st.show === 'all' && !!today;
  const sc = st.scale;

  // Widget'ta olduğu gibi Güneş geri sayım hedefi değildir
  const next = flattenMoments(days).find((m) => m.key !== 'gunes' && m.at.getTime() > now.getTime());
  const todayKey = ymd(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const hhmm = next ? `${pad(next.at.getHours())}:${pad(next.at.getMinutes())}` : '--:--';

  const txt = (size: number, color: string, extra?: object) => ({ fontSize: size * sc, color, ...extra });
  const minutesOf = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : -1;
  };

  const countdownSize = showAll && !wide ? 18 : wide ? 32 : 30;
  const timeSize = st.countdown ? (wide ? 18 : 14) : wide ? 28 : 26;

  const header = next ? (
    <>
      <Text style={txt(showAll && !wide ? 12 : 13, st.textMuted)}>{PRAYER_LABELS[next.key]} vaktine</Text>
      {!wide && st.countdown ? <Text style={txt(countdownSize, st.text, { fontWeight: '700', fontVariant: ['tabular-nums'] })}>{clock(next.at.getTime() - now.getTime())}</Text> : null}
      <Text style={txt(timeSize, st.accent, { fontWeight: '700' })}>{hhmm}</Text>
    </>
  ) : (
    <>
      <Text style={txt(13, st.textMuted)}>Vakitleri yüklemek için</Text>
      <Text style={txt(14, st.accent, { fontWeight: '700' })}>uygulamayı açın</Text>
    </>
  );

  const list = showAll ? (
    wide ? (
      <View style={{ flexDirection: 'row', marginTop: 8 }}>
        {PRAYER_ORDER.map((k) => {
          const t = today!.times[k];
          const isNext = next?.key === k && ymd(next.at) === todayKey;
          const color = isNext ? st.accent : minutesOf(t) <= nowMin ? st.textMuted : st.text;
          return (
            <View key={k} style={{ flex: 1, alignItems: 'center' }}>
              <Text style={txt(10, color)}>{PRAYER_LABELS[k]}</Text>
              <Text style={txt(12, color, { fontWeight: '700' })}>{t}</Text>
            </View>
          );
        })}
      </View>
    ) : (
      <View style={{ alignSelf: 'stretch', marginTop: 4 }}>
        {PRAYER_ORDER.map((k) => {
          const t = today!.times[k];
          const isNext = next?.key === k && ymd(next.at) === todayKey;
          const color = isNext ? st.accent : minutesOf(t) <= nowMin ? st.textMuted : st.text;
          return (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={txt(11, color)}>{PRAYER_LABELS[k]}</Text>
              <Text style={txt(11, color, { fontWeight: '700' })}>{t}</Text>
            </View>
          );
        })}
      </View>
    )
  ) : null;

  return (
    <LinearGradient colors={['#1d3b53', '#3f7d9b', '#d9a35f']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22, padding: 18, alignItems: 'center' }}>
      <View
        style={{
          width: wide ? '100%' : 172,
          minHeight: wide ? (showAll ? 112 : 84) : showAll ? 188 : 128,
          borderRadius: 24,
          backgroundColor: rgba(st.bg, st.bgAlpha / 255),
          borderWidth: 1.5,
          borderColor: rgba(st.accent, 0.43),
          padding: wide ? 14 : 12,
          justifyContent: 'center',
        }}
        accessibilityLabel="Widget önizlemesi"
      >
        {wide ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                {header}
                {location.label ? (
                  <Text numberOfLines={1} style={txt(11, st.textMuted)}>
                    {location.label}
                  </Text>
                ) : null}
              </View>
              {next && st.countdown ? <Text style={txt(32, st.text, { fontWeight: '700', fontVariant: ['tabular-nums'] })}>{clock(next.at.getTime() - now.getTime())}</Text> : null}
            </View>
            {list}
          </>
        ) : (
          <View style={{ alignItems: 'center' }}>
            {header}
            {list}
            {!showAll && location.label ? (
              <Text numberOfLines={1} style={txt(11, st.textMuted, { marginTop: 2 })}>
                {location.label}
              </Text>
            ) : null}
          </View>
        )}
      </View>
    </LinearGradient>
  );
}
