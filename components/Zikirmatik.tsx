import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotion } from '@/hooks/useMotion';
import { useTheme } from '@/hooks/useTheme';
import { addZikir } from '@/services/dailyProgress';
import { KEYS, readJSON, writeJSON } from '@/services/storage';
import { Chip } from './Chip';
import { GlassButton } from './GlassButton';
import { GlassCard } from './GlassCard';
import { Segmented } from './Segmented';
import { Txt } from './Txt';

/** Kayıtta sıra numarası tutulur: yeni zikirler yalnızca sona eklenir. */
const ZIKIRLER = [
  { id: 'subhanallah', label: 'Sübhânallah', arabic: 'سُبْحَانَ اللَّهِ', meaning: 'Allah her türlü eksiklikten uzaktır.' },
  { id: 'elhamdulillah', label: 'Elhamdülillah', arabic: 'الْحَمْدُ لِلَّهِ', meaning: 'Hamd Allah’a mahsustur.' },
  { id: 'allahuekber', label: 'Allâhü ekber', arabic: 'اللَّهُ أَكْبَرُ', meaning: 'Allah en büyüktür.' },
  { id: 'kelimetevhid', label: 'Lâ ilâhe illallah', arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ', meaning: 'Allah’tan başka ilâh yoktur.' },
  { id: 'estagfirullah', label: 'Estağfirullah', arabic: 'أَسْتَغْفِرُ اللَّهَ', meaning: 'Allah’tan bağışlanma dilerim.' },
  { id: 'salavat', label: 'Salavat', arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', meaning: 'Allah’ım, Muhammed’e salât eyle.' },
  { id: 'hamd', label: 'Sübhânallahi ve bihamdihî', arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', meaning: 'Allah’ı hamd ile tesbih ederim.' },
  { id: 'havkale', label: 'Lâ havle', arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', meaning: 'Güç ve kuvvet ancak Allah’ın yardımıyladır.' },
  { id: 'hasbunallah', label: 'Hasbünallah', arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', meaning: 'Allah bize yeter, O ne güzel vekildir.' },
];

type Target = '33' | '99' | 'sinirsiz' | 'ozel';
type ZikirMode = 'zikirmatik' | 'tespih';
type TasTheme = 'tema' | 'kehribar' | 'zumrut' | 'inci';

const TAS_COLORS: Record<Exclude<TasTheme, 'tema'>, { label: string; main: string; glow: string }> = {
  kehribar: { label: 'Kehribar', main: '#F59E0B', glow: '#FDE68A' },
  zumrut: { label: 'Zümrüt', main: '#10B981', glow: '#A7F3D0' },
  inci: { label: 'İnci', main: '#CBD5E1', glow: '#FFFFFF' },
};

interface ZikirState {
  zikir: number;
  count: number;
  total: number;
  target: Target;
  customTarget?: number;
  /** 'yuzuk' eski sürümlerden kalabilir */
  mode?: ZikirMode | 'yuzuk';
  tas?: TasTheme;
}

const S = 300;
const M = S / 2;
const R = 130;
const C = 2 * Math.PI * R;
const BEADS = 33;
const BEAD_POS = Array.from({ length: BEADS }, (_, i) => {
  // Tepede imame için boşluk kalır
  const a = ((i + 1) / (BEADS + 1)) * 2 * Math.PI - Math.PI / 2;
  return { x: M + R * Math.cos(a), y: M + R * Math.sin(a) };
});

export function Zikirmatik() {
  const theme = useTheme();
  const h = useHaptics();
  const motion = useMotion();
  const { width } = useWindowDimensions();
  const [s, setS] = useState<ZikirState>({ zikir: 0, count: 0, total: 0, target: '33', mode: 'tespih', tas: 'tema' });
  const loaded = useRef(false);
  const press = useSharedValue(1);
  const wave = useSharedValue(1);

  useEffect(() => {
    readJSON<ZikirState>(KEYS.zikir).then((v) => {
      if (v) setS((d) => ({ ...d, ...v }));
      loaded.current = true;
    });
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    const t = setTimeout(() => void writeJSON(KEYS.zikir, s), 400);
    return () => clearTimeout(t);
  }, [s]);

  const mode: ZikirMode = s.mode === 'tespih' ? 'tespih' : 'zikirmatik';
  const tasId: TasTheme = s.tas ?? 'tema';
  const tas = tasId === 'tema' ? { main: theme.accent, glow: theme.accentSoft } : TAS_COLORS[tasId];
  const targetN = s.target === 'sinirsiz' ? 0 : s.target === 'ozel' ? Math.max(1, s.customTarget ?? 100) : Number(s.target);
  const z = ZIKIRLER[s.zikir] ?? ZIKIRLER[0];
  const inLap = targetN ? s.count % targetN || (s.count > 0 ? targetN : 0) : 0;
  const progress = targetN ? inLap / targetN : 0;
  const activeBead = s.count === 0 ? -1 : (s.count - 1) % BEADS;
  const laps = targetN ? Math.floor(s.count / targetN) : 0;

  const count = () => {
    const n = s.count + 1;
    if (targetN && n % targetN === 0) h.heavy();
    else h.tap();
    if (motion) {
      press.value = withSequence(withTiming(0.955, { duration: 60 }), withSpring(1, { damping: 10, stiffness: 260 }));
      wave.value = 0;
      wave.value = withTiming(1, { duration: 620, easing: Easing.out(Easing.quad) });
    }
    setS({ ...s, count: n, total: s.total + 1 });
    addZikir();
  };
  const undo = () => {
    if (s.count === 0) return;
    h.select();
    setS({ ...s, count: s.count - 1, total: Math.max(0, s.total - 1) });
    addZikir(-1);
  };

  const orb = useAnimatedStyle(() => ({ transform: [{ scale: press.value }] }));
  const ripple = useAnimatedStyle(() => ({ opacity: (1 - wave.value) * 0.5, transform: [{ scale: 0.74 + wave.value * 0.34 }] }));
  const size = Math.min(width - 36, 330);

  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}>
        {ZIKIRLER.map((item, i) => (
          <Chip key={item.id} label={item.label} active={i === s.zikir} onPress={() => setS({ ...s, zikir: i, count: 0 })} />
        ))}
      </ScrollView>

      <View className="mt-5 items-center">
        <Txt variant="arabic" numberOfLines={1} adjustsFontSizeToFit style={{ textAlign: 'center', fontSize: 30, lineHeight: 74, color: theme.accent }}>
          {z.arabic}
        </Txt>
        <Txt variant="muted" className="text-center">
          {z.meaning}
        </Txt>
      </View>

      <View className="mt-3 items-center justify-center" style={{ height: size }}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: tas.main }, ripple]} />
        <Animated.View style={orb}>
          <Pressable onPress={count} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={`${z.label}, say`} accessibilityValue={{ text: String(s.count) }}>
            <Svg width={size} height={size} viewBox={`0 0 ${S} ${S}`} style={{ position: 'absolute' }}>
              <Defs>
                <RadialGradient id="zikir-isik" cx="0.5" cy="0.5" r="0.5">
                  <Stop offset="0.4" stopColor={tas.main} stopOpacity={0.24} />
                  <Stop offset="1" stopColor={tas.main} stopOpacity={0} />
                </RadialGradient>
                <LinearGradient id="zikir-cam" x1="0" y1="0" x2="0.3" y2="1">
                  <Stop offset="0" stopColor="#FFFFFF" stopOpacity={theme.mode === 'light' ? 0.95 : 0.2} />
                  <Stop offset="0.5" stopColor={tas.main} stopOpacity={0.1} />
                  <Stop offset="1" stopColor={tas.main} stopOpacity={0.22} />
                </LinearGradient>
                <LinearGradient id="zikir-parilti" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#FFFFFF" stopOpacity={theme.mode === 'light' ? 0.8 : 0.2} />
                  <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
                </LinearGradient>
                <RadialGradient id="zikir-tane" cx="0.36" cy="0.3" r="0.75">
                  <Stop offset="0" stopColor={tas.glow} />
                  <Stop offset="0.55" stopColor={tas.main} />
                  <Stop offset="1" stopColor={tas.main} stopOpacity={0.72} />
                </RadialGradient>
              </Defs>
              <Circle cx={M} cy={M} r={M} fill="url(#zikir-isik)" />
              <Circle cx={M} cy={M} r={103} fill="url(#zikir-cam)" stroke={theme.glassBorder} strokeWidth={1.2} />
              {/* Cam kürenin üstündeki parıltı */}
              <Ellipse cx={M} cy={M - 60} rx={68} ry={34} fill="url(#zikir-parilti)" />
              {mode === 'tespih' ? (
                <>
                  <Circle cx={M} cy={M} r={R} stroke={tas.main} strokeOpacity={0.4} strokeWidth={1.4} fill="none" />
                  {BEAD_POS.map((b, i) => {
                    const on = i <= activeBead;
                    return <Circle key={i} cx={b.x} cy={b.y} r={i === activeBead ? 11.5 : 9} fill={on ? 'url(#zikir-tane)' : theme.fillStrong} stroke={i === activeBead ? tas.glow : on ? 'none' : theme.glassBorder} strokeWidth={i === activeBead ? 2 : 1} />;
                  })}
                  <Path d={`M ${M} ${M - R + 9} L ${M - 5} ${M - R - 13} Q ${M} ${M - R - 19} ${M + 5} ${M - R - 13} Z`} fill="url(#zikir-tane)" />
                </>
              ) : (
                <G rotation={-90} origin={`${M}, ${M}`}>
                  <Circle cx={M} cy={M} r={R} stroke={theme.fillStrong} strokeWidth={13} fill="none" />
                  {progress > 0 ? <Circle cx={M} cy={M} r={R} stroke={tas.main} strokeWidth={13} strokeLinecap="round" fill="none" strokeDasharray={`${C} ${C}`} strokeDashoffset={C * (1 - progress)} /> : null}
                </G>
              )}
            </Svg>
            <Txt allowFontScaling={false} style={{ fontSize: (s.count > 9999 ? 48 : 68) / theme.fontScale, lineHeight: 78 / theme.fontScale, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
              {s.count}
            </Txt>
            <Txt allowFontScaling={false} style={{ fontSize: 14 / theme.fontScale, fontWeight: '600', color: theme.textMuted }}>
              {s.count === 0 ? 'Saymak için dokun' : targetN ? (laps > 0 ? `${laps} tur tamam` : `${targetN - inLap} kaldı`) : 'Hedefsiz'}
            </Txt>
          </Pressable>
        </Animated.View>
      </View>

      <View className="mt-3 flex-row items-center justify-between px-2">
        <GlassButton icon="undo" label="Son sayımı geri al" size={52} onPress={undo} disabled={s.count === 0} />
        <View className="items-center">
          <Txt variant="small">Toplam</Txt>
          <Txt className="text-xl font-bold" style={{ fontVariant: ['tabular-nums'] }}>
            {s.total.toLocaleString('tr-TR')}
          </Txt>
        </View>
        <GlassButton
          icon="reset"
          label="Sayacı sıfırla"
          size={52}
          disabled={s.count === 0}
          onPress={() => {
            h.medium();
            setS({ ...s, count: 0 });
          }}
        />
      </View>

      <GlassCard className="mt-6">
        <Txt variant="muted" className="mb-2">
          Hedef
        </Txt>
        <Segmented<Target>
          options={[
            { id: '33', label: '33' },
            { id: '99', label: '99' },
            { id: 'ozel', label: 'Özel' },
            { id: 'sinirsiz', label: 'Yok' },
          ]}
          value={s.target}
          onChange={(target) => setS({ ...s, target, count: 0 })}
        />
        {s.target === 'ozel' ? (
          <TextInput
            value={String(s.customTarget ?? 100)}
            onChangeText={(txt) => {
              const n = parseInt(txt.replace(/\D/g, ''), 10);
              setS({ ...s, customTarget: Number.isNaN(n) ? 1 : Math.min(99999, Math.max(1, n)) });
            }}
            keyboardType="number-pad"
            maxLength={5}
            className="mt-3 rounded-2xl px-4 py-3 text-center"
            style={{ color: theme.text, fontSize: 18, fontWeight: '700', backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder }}
            accessibilityLabel="Hedef sayı"
          />
        ) : null}
        <Txt variant="muted" className="mb-2 mt-5">
          Görünüm
        </Txt>
        <Segmented<ZikirMode>
          options={[
            { id: 'tespih', label: 'Tespih' },
            { id: 'zikirmatik', label: 'Halka' },
          ]}
          value={mode}
          onChange={(m) => setS({ ...s, mode: m })}
        />
        <View className="mt-3 flex-row flex-wrap gap-2">
          <Chip label="Tema rengi" color={theme.accent} active={tasId === 'tema'} onPress={() => setS({ ...s, tas: 'tema' })} />
          {(Object.keys(TAS_COLORS) as Exclude<TasTheme, 'tema'>[]).map((k) => (
            <Chip key={k} label={TAS_COLORS[k].label} color={TAS_COLORS[k].main} active={tasId === k} onPress={() => setS({ ...s, tas: k })} />
          ))}
        </View>
      </GlassCard>
    </View>
  );
}
