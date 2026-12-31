import { Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { PRAYER_LABELS, PRAYER_ORDER } from '@/constants/prayers';
import { usePrayer } from '@/context/PrayerContext';
import { ayetOfDay } from '@/data/ayetler';
import { flattenMoments, ymd, type PrayerMoment } from '@/services/prayerTimeService';
import type { Settings } from '@/services/settings';
import { resolveWidgetStyle, rgba } from '@/services/widgetStyle';

const pad = (n: number) => String(n).padStart(2, '0');
const FIVE = PRAYER_ORDER.filter((k) => k !== 'gunes');
/** Android Chronometer biçimi: 1 saatin altında "14:05", üstünde "1:14:05" */
const chrono = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  return `${h ? `${h}:` : ''}${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
};

function FiveTimes({ next, now, text, muted, accent, scale }: { next?: PrayerMoment; now: Date; text: string; muted: string; accent: string; scale: number }) {
  const { today } = usePrayer();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  return (
    <View style={{ flexDirection: 'row' }}>
      {FIVE.map((k) => {
        const t = today?.times[k] ?? '--:--';
        const [h, m] = t.split(':').map(Number);
        const isNext = next?.key === k && ymd(next.at) === ymd(now);
        const color = isNext ? accent : h * 60 + m <= nowMin ? muted : text;
        return (
          <View key={k} style={{ flex: 1, alignItems: 'center', paddingVertical: 5, borderRadius: 12, backgroundColor: isNext ? rgba(accent, 0.235) : 'transparent' }}>
            <Text style={{ fontSize: 12 * scale, color }}>{PRAYER_LABELS[k]}</Text>
            <Text style={{ fontSize: 14 * scale, color, fontWeight: '700' }}>{t}</Text>
          </View>
        );
      })}
    </View>
  );
}

const DARK_PILL = { borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.62)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' } as const;

/** Duvar kâğıdının üstünde okunan yazı */
const ON_WALL = { color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } } as const;

/** Kilit ekranındaki vakit: sade (nur_lock_screen.xml) ya da çubuk (nur_widget_lock.xml) görünümünün karşılığı. */
export function LockBar({ settings, now, times }: { settings: Settings; now: Date; times: boolean }) {
  const { days } = usePrayer();
  const st = resolveWidgetStyle(settings);
  const sc = st.scale;
  const accent = st.text === '#1F1B14' ? '#F5C26B' : st.accent;
  const next = flattenMoments(days).find((m) => m.key !== 'gunes' && m.at.getTime() > now.getTime());
  if (settings.lockScreen.style === 'sade') {
    const ayet = ayetOfDay(now);
    const sun = next?.key === 'ogle' || next?.key === 'ikindi';
    return (
      <View testID="widget-lock" style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 13, borderRadius: 24, backgroundColor: settings.lockScreen.backdrop ? 'rgba(0,0,0,0.4)' : 'transparent' }} accessibilityLabel="Kilit ekranı önizlemesi">
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1, marginRight: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="book-outline" size={13} color="#FFFFFF" />
              <Text style={[ON_WALL, { marginLeft: 5, fontSize: 13, fontWeight: '700' }]}>Günün ayeti</Text>
            </View>
            <Text numberOfLines={4} style={[ON_WALL, { marginTop: 2, fontSize: 15, lineHeight: 20, fontWeight: '500' }]}>“{ayet.meaning}”</Text>
            <Text style={[ON_WALL, { marginTop: 1, fontSize: 13, fontWeight: '500', color: 'rgba(255,255,255,0.95)' }]}>{ayet.ref}</Text>
          </View>
          <Icon name={sun ? 'sunny-outline' : 'moon-star'} size={28} color="#FFFFFF" />
          <View style={{ marginLeft: 10 }}>
            <Text style={[ON_WALL, { fontSize: 15, fontWeight: '700' }]}>{next ? `${PRAYER_LABELS[next.key]} vaktine` : 'Taha'}</Text>
            <Text style={[ON_WALL, { fontSize: 28, lineHeight: 34, fontWeight: '900', fontVariant: ['tabular-nums'] }]}>{next ? chrono(next.at.getTime() - now.getTime()) : ''}</Text>
            <Text style={[ON_WALL, { fontSize: 13, fontWeight: '500', color: 'rgba(255,255,255,0.95)' }]}>{next ? `Vakit ${pad(next.at.getHours())}:${pad(next.at.getMinutes())}` : ''}</Text>
          </View>
        </View>
        {times ? <View style={{ marginTop: 10 }}><FiveTimes next={next} now={now} text="#FFFFFF" muted="rgba(255,255,255,0.7)" accent="#FFFFFF" scale={1} /></View> : null}
      </View>
    );
  }
  return (
    <View testID="widget-lock" style={{ alignItems: 'center' }} accessibilityLabel="Kilit ekranı önizlemesi">
      <View style={[DARK_PILL, { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6 }]}>
        <Text style={{ fontSize: 17 * sc, fontWeight: '700', color: '#FFFFFF' }}>{next ? PRAYER_LABELS[next.key] : 'Taha'}</Text>
        <Text style={{ marginLeft: 6, fontSize: 17 * sc, fontWeight: '700', color: accent }}>{next ? `${pad(next.at.getHours())}:${pad(next.at.getMinutes())}` : ''}</Text>
        {st.countdown && next ? <Text style={{ marginLeft: 10, fontSize: 14 * sc, color: 'rgba(255,255,255,0.9)', fontVariant: ['tabular-nums'] }}>{chrono(next.at.getTime() - now.getTime())} kaldı</Text> : null}
      </View>
      {times ? (
        <View style={[DARK_PILL, { alignSelf: 'stretch', marginTop: 6, padding: 3 }]}>
          <FiveTimes next={next} now={now} text="#FFFFFF" muted="rgba(255,255,255,0.7)" accent={accent} scale={sc} />
        </View>
      ) : null}
    </View>
  );
}
