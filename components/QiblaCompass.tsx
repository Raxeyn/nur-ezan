import * as Location from 'expo-location';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Polygon, RadialGradient, Stop } from 'react-native-svg';
import { Glass, tint } from '@/components/Glass';
import { Icon } from '@/components/Icon';
import { Txt } from '@/components/Txt';
import { usePrayer } from '@/context/PrayerContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotion } from '@/hooks/useMotion';
import { useTheme } from '@/hooks/useTheme';

const KAABA_LAT = 21.422487;
const KAABA_LNG = 39.826206;
const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

/** Konumdan Kâbe'ye (21.4225° N, 39.8262° E) büyük daire açısını (0-360°) hesaplar. */
export function calculateQiblaBearing(lat: number, lng: number): number {
  const phi1 = toRad(lat);
  const phi2 = toRad(KAABA_LAT);
  const dLambda = toRad(KAABA_LNG - lng);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Kâbe'ye kuş uçuşu uzaklık (km) */
export function distanceToKaaba(lat: number, lng: number): number {
  const a = Math.sin(toRad(KAABA_LAT - lat) / 2) ** 2 + Math.cos(toRad(lat)) * Math.cos(toRad(KAABA_LAT)) * Math.sin(toRad(KAABA_LNG - lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

/** En kısa açı farkı (-180..+180) */
const delta = (from: number, to: number) => ((to - from + 540) % 360) - 180;

const NUM = new Intl.NumberFormat('tr-TR');
/** Çizim kutusu ve yarıçaplar */
const S = 320;
const M = S / 2;
const RIM = 136;
const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);
const CARDINALS = [
  { deg: 0, label: 'K' },
  { deg: 90, label: 'D' },
  { deg: 180, label: 'G' },
  { deg: 270, label: 'B' },
];
const at = (deg: number, r: number) => ({ x: M + r * Math.cos(toRad(deg - 90)), y: M + r * Math.sin(toRad(deg - 90)) });

/** Tepeden kıbleye dönülecek yönü gösteren yay */
function turnArc(diff: number, r: number): string {
  const e = at(diff, r);
  return `M ${M} ${M - r} A ${r} ${r} 0 0 ${diff > 0 ? 1 : 0} ${e.x} ${e.y}`;
}

function Fact({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View className="flex-1 items-center py-3" style={{ borderRadius: 22, overflow: 'hidden', backgroundColor: theme.glass, borderWidth: 1, borderColor: theme.glassBorder }}>
      <Glass radius={22} />
      <Txt variant="small">{label}</Txt>
      <Txt className="mt-0.5 text-lg font-bold" style={{ fontVariant: ['tabular-nums'] }}>
        {value}
      </Txt>
    </View>
  );
}

/** Yalnızca ekranda olduğu sürece kurulmalı: pusula sensörü açık kaldıkça pil harcar. */
export function QiblaCompass() {
  const { location } = usePrayer();
  const theme = useTheme();
  const h = useHaptics();
  const motion = useMotion();
  const { width } = useWindowDimensions();
  const [heading, setHeading] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [status, setStatus] = useState<'loading' | 'active' | 'unavailable'>('loading');
  const smooth = useRef<number | null>(null);
  const wasAligned = useRef(false);
  /** Sarılmamış açı: 359° → 1° geçişinde kadran ters yöne tur atmaz */
  const turn = useSharedValue(0);

  const qibla = useMemo(() => calculateQiblaBearing(location.latitude, location.longitude), [location.latitude, location.longitude]);
  const km = useMemo(() => Math.round(distanceToKaaba(location.latitude, location.longitude)), [location.latitude, location.longitude]);

  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let mounted = true;
    (async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (!perm.granted && !(await Location.requestForegroundPermissionsAsync()).granted) {
          if (mounted) setStatus('unavailable');
          return;
        }
        const s = await Location.watchHeadingAsync((data) => {
          if (!mounted) return;
          const raw = data.trueHeading >= 0 ? data.trueHeading : data.magHeading;
          if (raw < 0 || Number.isNaN(raw)) return;
          const prev = smooth.current ?? raw;
          smooth.current = (prev + delta(prev, raw) * 0.3 + 360) % 360;
          setHeading(smooth.current);
          setAccuracy(data.accuracy);
          setStatus('active');
        });
        // Ekran bu sırada kapandıysa sensör açık kalmasın
        if (mounted) sub = s;
        else s.remove();
      } catch {
        if (mounted) setStatus('unavailable');
      }
    })();
    return () => {
      mounted = false;
      sub?.remove();
    };
  }, []);

  const target = useRef(0);
  useEffect(() => {
    if (heading === null) return;
    target.current += delta(((-target.current % 360) + 360) % 360, heading) * -1;
    turn.value = motion ? withTiming(target.current, { duration: 140, easing: Easing.out(Easing.quad) }) : target.current;
  }, [heading, motion, turn]);

  const diff = heading !== null ? delta(heading, qibla) : 0;
  const aligned = heading !== null && Math.abs(diff) <= 5;
  useEffect(() => {
    if (aligned && !wasAligned.current) h.success();
    wasAligned.current = aligned;
  }, [aligned, h]);

  const tone = aligned ? theme.success : theme.accent;
  const dial = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  const upright = useAnimatedStyle(() => ({ transform: [{ rotate: `${-turn.value}deg` }] }));
  const size = Math.min(width - 36, 340);
  const k = size / S;
  const spot = (deg: number, r: number, box: number) => {
    const p = at(deg, r);
    return { position: 'absolute' as const, left: p.x * k - box / 2, top: p.y * k - box / 2, width: box, height: box, alignItems: 'center' as const, justifyContent: 'center' as const };
  };

  const text =
    status === 'unavailable'
      ? { big: `${Math.round(qibla)}°`, small: 'kuzeyden sağa', note: 'Bu telefonda pusula sensörü kullanılamıyor. Yönü başka bir pusulayla bulabilirsin.' }
      : heading === null
        ? { big: '…', small: 'Pusula açılıyor', note: 'Telefonu yere paralel tut.' }
        : aligned
          ? { big: 'Kıble', small: 'Tam karşında', note: 'Allah kabul etsin.' }
          : { big: `${Math.abs(Math.round(diff))}°`, small: diff > 0 ? 'sağa dön' : 'sola dön', note: 'Telefonu yere paralel tut.' };
  const weak = status === 'active' && accuracy !== null && accuracy < 2;

  return (
    <View className="items-center">
      <View style={{ width: size, height: size }} accessible accessibilityLabel={`Kıble pusulası. ${text.big} ${text.small}`}>
        {/* Sabit katman: cam kadran, dönüş yayı ve tepedeki işaret */}
        <Svg width={size} height={size} viewBox={`0 0 ${S} ${S}`} style={{ position: 'absolute' }}>
          <Defs>
            <RadialGradient id="kible-isik" cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0.55" stopColor={tone} stopOpacity={aligned ? 0.34 : 0.12} />
              <Stop offset="1" stopColor={tone} stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id="kible-cam" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={theme.mode === 'light' ? 0.9 : 0.16} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={theme.mode === 'light' ? 0.4 : 0.03} />
            </LinearGradient>
          </Defs>
          <Circle cx={M} cy={M} r={M} fill="url(#kible-isik)" />
          <Circle cx={M} cy={M} r={RIM} fill="url(#kible-cam)" stroke={aligned ? theme.success : theme.glassBorder} strokeWidth={aligned ? 2.5 : 1.2} />
          <Circle cx={M} cy={M} r={78} fill={theme.glass} stroke={theme.glassBorder} strokeWidth={1} />
          {heading !== null && !aligned ? <Path d={turnArc(diff, 92)} stroke={tone} strokeWidth={5} strokeLinecap="round" fill="none" strokeOpacity={0.85} /> : null}
          {aligned ? <Circle cx={M} cy={M} r={92} stroke={theme.success} strokeWidth={5} fill="none" /> : null}
          <Polygon points={`${M},${M - RIM + 3} ${M - 9},${M - RIM - 13} ${M + 9},${M - RIM - 13}`} fill={tone} stroke={tone} strokeWidth={3} strokeLinejoin="round" />
        </Svg>
        {/* Telefonla dönen katman: çizgiler, yönler ve Kâbe */}
        <Animated.View style={[{ position: 'absolute', width: size, height: size }, dial]}>
          <Svg width={size} height={size} viewBox={`0 0 ${S} ${S}`} style={{ position: 'absolute' }}>
            {TICKS.map((deg) => {
              const main = deg % 90 === 0;
              const mid = deg % 30 === 0;
              return (
                <G key={deg} rotation={deg} origin={`${M}, ${M}`}>
                  <Line x1={M} y1={M - RIM + 6} x2={M} y2={M - RIM + (main ? 17 : mid ? 14 : 11)} stroke={deg === 0 ? theme.accent : theme.text} strokeOpacity={main ? 0.95 : mid ? 0.55 : 0.24} strokeWidth={main ? 2.6 : 1.4} strokeLinecap="round" />
                </G>
              );
            })}
          </Svg>
          {CARDINALS.map((c) => (
            <Animated.View key={c.label} style={[spot(c.deg, 108, 28), upright]}>
              <Txt allowFontScaling={false} style={{ fontSize: 16 / theme.fontScale, fontWeight: '800', color: c.deg === 0 ? theme.accent : theme.text }}>
                {c.label}
              </Txt>
            </Animated.View>
          ))}
          <Animated.View style={[spot(qibla, RIM, 50), upright]}>
            <View style={{ width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.bg, borderWidth: 2, borderColor: tone, shadowColor: tone, shadowOpacity: 0.6, shadowRadius: 10, elevation: 6 }}>
              <Icon name="kaaba" size={27} color={tone} />
            </View>
          </Animated.View>
        </Animated.View>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <Txt allowFontScaling={false} style={{ fontSize: (aligned ? 34 : 44) / theme.fontScale, lineHeight: 50 / theme.fontScale, fontWeight: '800', color: aligned ? theme.success : theme.text, fontVariant: ['tabular-nums'] }}>
            {text.big}
          </Txt>
          <Txt allowFontScaling={false} style={{ fontSize: 15 / theme.fontScale, fontWeight: '600', color: aligned ? theme.success : theme.textMuted }}>
            {text.small}
          </Txt>
        </View>
      </View>

      <View className="mt-5 flex-row self-stretch" style={{ gap: 10 }}>
        <Fact label="Kâbe yönü" value={`${Math.round(qibla)}°`} />
        <Fact label="Uzaklık" value={`${NUM.format(km)} km`} />
      </View>
      <View className="mt-3 flex-row items-center self-stretch px-4 py-3" style={{ borderRadius: 20, backgroundColor: weak ? tint(theme.accent, 0.14) : 'transparent' }}>
        <Icon name={weak ? 'warning' : 'information-circle-outline'} size={18} color={weak ? theme.accent : theme.textMuted} />
        <Txt variant="muted" className="ml-2.5 flex-1">
          {weak ? 'Pusula hassas değil. Telefonu havada 8 çizer gibi gezdir, metalden ve mıknatıslı kılıftan uzak tut.' : `${text.note} ${location.label}`}
        </Txt>
      </View>
    </View>
  );
}
