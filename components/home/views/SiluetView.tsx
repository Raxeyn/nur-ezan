import { LinearGradient } from 'expo-linear-gradient';
import { Image, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Txt } from '@/components/Txt';
import { PALETTES, type ThemePeriod } from '@/constants/theme';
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
  const big = 54 / theme.fontScale;
  return (
    <View style={{ height: HEIGHT, borderRadius: 30, overflow: 'hidden' }}>
      <LinearGradient colors={SKY[period]} locations={[0, 0.55, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 60 }} />
      <Svg width={width} height={HEIGHT} style={{ position: 'absolute' }}>
        <Defs>
          <RadialGradient id={`siluet-${period}`} cx={sun.x} cy={sun.y} r={130} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={accent} stopOpacity={0.55} />
            <Stop offset="1" stopColor={accent} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {night ? STARS.map((s, i) => <Circle key={i} cx={s.x * width} cy={s.y * HEIGHT} r={s.r} fill="#FFFFFF" fillOpacity={s.o} />) : null}
        <Rect width={width} height={HEIGHT} fill={`url(#siluet-${period})`} />
        {/* Akşam vakti güneş batmıştır: yalnızca ufuktaki kızıllık kalır */}
        {night || period === 'aksam' ? null : <Circle cx={sun.x} cy={sun.y} r={24} fill="#FFF3D6" />}
      </Svg>
      <Image source={MOSQUE} style={mosque} tintColor={ink} resizeMode="stretch" />
      {period === 'ogle' || period === 'ikindi' ? null : <Image source={GLOW} style={mosque} tintColor={accent} resizeMode="stretch" />}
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
