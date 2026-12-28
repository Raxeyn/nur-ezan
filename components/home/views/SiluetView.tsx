import { LinearGradient } from 'expo-linear-gradient';
import { Image, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { Txt } from '@/components/Txt';
import { PALETTES, type ThemePeriod } from '@/constants/theme';
import { useEnter, useLoop } from '@/hooks/useMotion';
import { PERIOD_FOR, useTheme } from '@/hooks/useTheme';
import { DIGITS, TimesStrip, useCountdown, type HomeViewProps } from './shared';

const HEIGHT = 372;
/** Görselin yükseklik / genişlik oranı */
const MOSQUE_RATIO = 520 / 1000;
const MOSQUE = require('../../../assets/images/widget/nur_art_mosque.png');
const GLOW = require('../../../assets/images/widget/nur_art_glow.png');

/** Günün saatine göre gökyüzü (temadan bağımsız: seher, gündüz, ikindi, gün batımı, gece). */
const SKY: Record<ThemePeriod, [string, string, string]> = {
  imsak: ['#101A44', '#4A4384', '#D98F7E'],
  ogle: ['#0E5A86', '#3F93B8', '#A9D3DC'],
  ikindi: ['#2B5876', '#B98A5A', '#F0BE72'],
  aksam: ['#2A1440', '#A33A4C', '#F2935C'],
  yatsi: ['#04061A', '#111A4A', '#33417F'],
};
/** Sabit ama düzensiz dağılım */
const rnd = (i: number, k: number) => Math.abs(Math.sin((i + 1) * k) * 43758.5453) % 1;
const STARS = Array.from({ length: 46 }, (_, i) => ({ x: rnd(i, 12.9898), y: rnd(i, 78.233) * 0.55, r: i % 7 === 0 ? 1.7 : i % 3 === 0 ? 1.1 : 0.7, o: 0.35 + (i % 5) * 0.13 }));

const GLOW_R = 130;

/** Yumuşak bulut: üst üste binen saydam elipsler */
function Cloud({ width, opacity }: { width: number; opacity: number }) {
  return (
    <Svg width={width} height={width * 0.32} viewBox="0 0 150 48" opacity={opacity}>
      <Path d="M22 44C8 44 6 28 20 27C22 14 42 10 50 20C58 4 88 4 94 20C108 14 122 22 120 30C142 30 142 44 128 44Z" fill="#FFFFFF" />
    </Svg>
  );
}

/** Cami silüeti ve o anki gökyüzü. */
export function SiluetView(props: HomeViewProps) {
  const { width, current, rows } = props;
  const theme = useTheme();
  const c = useCountdown(props);
  const period = current ? PERIOD_FOR[current.key] : 'yatsi';
  const night = period === 'yatsi' || period === 'imsak';
  const accent = PALETTES[period].accentSoft;
  const ink = night ? '#050714' : '#0B1420';
  const mosqueW = width * 1.04;
  const mosque = { position: 'absolute' as const, left: (width - mosqueW) / 2, bottom: 66, width: mosqueW, height: mosqueW * MOSQUE_RATIO };
  // Gece ışık, görseldeki hilalin çevresindedir
  const sun = night ? { x: width * 0.56, y: 158 } : { x: width - 72, y: period === 'ogle' ? 70 : period === 'ikindi' ? 118 : 186 };
  const enter = useEnter(props.motion, 1500, 100);
  const breath = useLoop(props.motion, 3000);
  const drift = useLoop(props.motion, 14000);
  const starsA = useAnimatedStyle(() => ({ opacity: 0.35 + breath.value * 0.65 }));
  const starsB = useAnimatedStyle(() => ({ opacity: 1 - breath.value * 0.65 }));
  const rise = useAnimatedStyle(() => ({ opacity: enter.value, transform: [{ translateY: (1 - enter.value) * 90 }] }));
  const halo = useAnimatedStyle(() => ({ transform: [{ scale: 0.94 + breath.value * 0.14 }] }));
  const cloudA = useAnimatedStyle(() => ({ opacity: enter.value, transform: [{ translateX: (drift.value - 0.5) * 70 }] }));
  const cloudB = useAnimatedStyle(() => ({ opacity: enter.value, transform: [{ translateX: (0.5 - drift.value) * 60 }] }));
  // Cami, alttaki vakit şeridinin arkasından yükselir
  const mosqueIn = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - enter.value) * 46 }] }));
  const windows = useAnimatedStyle(() => ({ opacity: enter.value * (0.8 + breath.value * 0.2) }));
  const big = 54 / theme.fontScale;
  return (
    <View style={{ height: HEIGHT, borderRadius: 30, overflow: 'hidden' }}>
      <LinearGradient colors={SKY[period]} locations={[0, 0.55, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 60 }} />
      {night
        ? [starsA, starsB].map((style, g) => (
            <Animated.View key={g} style={[{ position: 'absolute' }, style]}>
              <Svg width={width} height={HEIGHT}>
                {STARS.map((s, k) => (k % 2 === g ? <Circle key={k} cx={s.x * width} cy={s.y * HEIGHT} r={s.r} fill="#FFFFFF" fillOpacity={s.o} /> : null))}
              </Svg>
            </Animated.View>
          ))
        : null}
      {/* Işık ve (gündüzse) güneş ufuktan yükselir */}
      <Animated.View style={[{ position: 'absolute', left: sun.x - GLOW_R, top: sun.y - GLOW_R }, rise]}>
        <Animated.View style={halo}>
          <Svg width={GLOW_R * 2} height={GLOW_R * 2}>
            <Defs>
              <RadialGradient id={`siluet-${period}`} cx="0.5" cy="0.5" r="0.5">
                <Stop offset="0" stopColor={accent} stopOpacity={0.55} />
                <Stop offset="1" stopColor={accent} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={GLOW_R} cy={GLOW_R} r={GLOW_R} fill={`url(#siluet-${period})`} />
          </Svg>
        </Animated.View>
        {/* Akşam vakti güneş batmıştır: yalnızca ufuktaki kızıllık kalır */}
        {night || period === 'aksam' ? null : <View style={{ position: 'absolute', left: GLOW_R - 24, top: GLOW_R - 24, width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFF3D6' }} />}
      </Animated.View>
      {night ? null : (
        <>
          <Animated.View style={[{ position: 'absolute', left: width * 0.5, top: 112 }, cloudA]}>
            <Cloud width={120} opacity={0.34} />
          </Animated.View>
          <Animated.View style={[{ position: 'absolute', left: 10, top: 176 }, cloudB]}>
            <Cloud width={150} opacity={0.22} />
          </Animated.View>
        </>
      )}
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }, mosqueIn]}>
        <Image source={MOSQUE} style={mosque} tintColor={ink} resizeMode="stretch" />
        {period === 'ogle' || period === 'ikindi' ? null : <Animated.Image source={GLOW} style={[mosque, windows]} tintColor={accent} resizeMode="stretch" />}
      </Animated.View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 67, backgroundColor: ink, paddingHorizontal: 8, paddingTop: 4 }}>
        <TimesStrip rows={rows} width={width - 16} color="#FFFFFF" muted="rgba(255,255,255,0.72)" accent={accent} />
      </View>
      <View accessible accessibilityLabel={c.label} style={{ position: 'absolute', left: 22, top: 20 }}>
        <Txt allowFontScaling={false} style={{ fontSize: 19 / theme.fontScale, fontWeight: '700', color: '#FFFFFF' }}>
          {c.name} {c.hhmm}
        </Txt>
        <Txt allowFontScaling={false} style={{ fontSize: big, lineHeight: big * 1.12, letterSpacing: -1.5, fontWeight: '700', color: '#FFFFFF', ...DIGITS }}>
          {c.h}:{c.m}
        </Txt>
        <Txt allowFontScaling={false} style={{ fontSize: 14 / theme.fontScale, color: 'rgba(255,255,255,0.86)', ...DIGITS }}>
          {props.lite ? 'kaldı' : `${c.s} saniye kaldı`}
        </Txt>
      </View>
    </View>
  );
}
