import { LinearGradient } from 'expo-linear-gradient';
import { Image, Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { PRAYER_LABELS, PRAYER_ORDER } from '@/constants/prayers';
import { usePrayer } from '@/context/PrayerContext';
import { ayetOfDay } from '@/data/ayetler';
import { useNow } from '@/hooks/useNow';
import { flattenMoments, ymd, type PrayerMoment } from '@/services/prayerTimeService';
import type { Settings } from '@/services/settings';
import { widgetAccent } from '@/services/widgetService';
import { resolveWidgetStyle, rgba } from '@/services/widgetStyle';

const pad = (n: number) => String(n).padStart(2, '0');
const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
};

/** Widget verisi Android biçimindedir (#AARRGGBB); React Native #RRGGBBAA okuduğu için soluk yazı rengi çevrilir. */
function previewStyle(settings: Settings) {
  const st = resolveWidgetStyle(settings.widget, widgetAccent(settings));
  return { ...st, textMuted: rgba(`#${st.textMuted.slice(3)}`, parseInt(st.textMuted.slice(1, 3), 16) / 255) };
}

/**
 * Widget Düzenleme ekranındaki canlı önizleme: native widget ile aynı düzen, renk, saydamlık ve yazı ölçeği
 * (NurWidgetStyle.java / nur_widget_prayer*.xml'in birebir karşılığı). Duvar kâğıdı simgeseldir; saydamlığı göstermek içindir.
 */
export function WidgetPreview({ settings }: { settings: Settings }) {
  const { days, today, location } = usePrayer();
  const now = useNow(1000);
  const st = previewStyle(settings);
  const wide = st.layout === 'wide';
  const showAll = st.show === 'all' && !!today;
  const sc = st.scale;

  if (st.design === 'camii') return <CamiiPreview settings={settings} now={now} />;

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

const CAMII_HEIGHT = 158;
const FIVE = PRAYER_ORDER.filter((k) => k !== 'gunes');
const WALLPAPER = ['#1d3b53', '#3f7d9b', '#d9a35f'] as const;
/** Android Chronometer biçimi: 1 saatin altında "14:05", üstünde "1:14:05" */
const chrono = (ms: number) => clock(ms).replace(/^00:/, '').replace(/^0(\d:\d\d:)/, '$1');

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
  const st = previewStyle(settings);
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

/** Camili widget'ın önizlemesi (nur_widget_camii.xml karşılığı). */
function CamiiPreview({ settings, now }: { settings: Settings; now: Date }) {
  const { days, today, location } = usePrayer();
  const st = previewStyle(settings);
  const sc = st.scale;
  const next = flattenMoments(days).find((m) => m.key !== 'gunes' && m.at.getTime() > now.getTime());
  const lightBg = st.text === '#1F1B14';
  const pill = { backgroundColor: lightBg ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.62)', borderWidth: 1, borderColor: lightBg ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.2)', borderRadius: 16 };
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const name = next ? PRAYER_LABELS[next.key] : "Taha'yı açın";
  const hhmm = next ? `${pad(next.at.getHours())}:${pad(next.at.getMinutes())}` : '';
  const left = next ? `${chrono(next.at.getTime() - now.getTime())} kaldı` : '';

  const art = { position: 'absolute', right: 0, bottom: 0, height: CAMII_HEIGHT, width: (CAMII_HEIGHT * 1000) / 520, opacity: 0.9 } as const;
  return (
    <LinearGradient colors={WALLPAPER} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22, padding: 12 }}>
      <View
        testID="widget-camii"
        style={{ height: CAMII_HEIGHT, borderRadius: 24, overflow: 'hidden', backgroundColor: rgba(st.bg, st.bgAlpha / 255), paddingHorizontal: 14, paddingTop: 10, paddingBottom: 12, justifyContent: 'center' }}
        accessibilityLabel="Ana ekran widget önizlemesi"
      >
        <Image source={require('../assets/images/widget/nur_art_mosque.png')} style={art} tintColor={st.art} resizeMode="contain" />
        <Image source={require('../assets/images/widget/nur_art_glow.png')} style={art} tintColor={st.accent} resizeMode="contain" />
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 24, borderWidth: 1.5, borderColor: rgba(st.accent, 0.43) }} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ flex: 1, fontSize: 12 * sc, fontWeight: '700', letterSpacing: 0.6, color: st.accent }}>SIRADAKİ VAKİT</Text>
          <Text numberOfLines={1} style={[pill, { maxWidth: 150, paddingHorizontal: 10, paddingVertical: 2, fontSize: 12 * sc, color: st.text }]}>
            {location.label}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
          <Text style={{ fontSize: 23 * sc, fontWeight: '700', color: st.text }}>{name}</Text>
          <Text style={{ flex: 1, marginLeft: 8, fontSize: 23 * sc, fontWeight: '700', color: st.accent }}>{hhmm}</Text>
          {st.countdown && next ? <Text style={[pill, { paddingHorizontal: 10, paddingVertical: 4, fontSize: 14 * sc, fontWeight: '700', color: st.text, fontVariant: ['tabular-nums'] }]}>{left}</Text> : null}
        </View>
        <View style={[pill, { marginTop: 10, padding: 3 }]}><FiveTimes next={next} now={now} text={st.text} muted={st.textMuted} accent={st.accent} scale={sc} /></View>
      </View>

    </LinearGradient>
  );
}
