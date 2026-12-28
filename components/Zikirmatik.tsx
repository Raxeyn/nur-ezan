import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Rect } from 'react-native-svg';
import { useSettings } from '@/context/SettingsContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { addZikir } from '@/services/dailyProgress';
import { KEYS, readJSON, writeJSON } from '@/services/storage';
import { Chip } from './Chip';
import { GlassCard } from './GlassCard';
import { Icon } from './Icon';
import { Segmented } from './Segmented';
import { Txt } from './Txt';

const ZIKIRLER = [
  { id: 'subhanallah', label: 'Sübhânallah', arabic: 'سُبْحَانَ اللَّهِ' },
  { id: 'elhamdulillah', label: 'Elhamdülillah', arabic: 'الْحَمْدُ لِلَّهِ' },
  { id: 'allahuekber', label: 'Allâhü ekber', arabic: 'اللَّهُ أَكْبَرُ' },
  { id: 'kelimetevhid', label: 'Lâ ilâhe illallah', arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ' },
  { id: 'estagfirullah', label: 'Estağfirullah', arabic: 'أَسْتَغْفِرُ اللَّهَ' },
];

type Target = '33' | '99' | 'sinirsiz' | 'ozel';
type ZikirMode = 'zikirmatik' | 'tespih' | 'yuzuk';
type TasTheme = 'kehribar' | 'zumrut' | 'inci';

const TAS_COLORS: Record<TasTheme, { label: string; main: string; glow: string }> = {
  kehribar: { label: 'Kehribar', main: '#F59E0B', glow: '#FDE68A' },
  zumrut: { label: 'Zümrüt', main: '#10B981', glow: '#A7F3D0' },
  inci: { label: 'İnci', main: '#E2E8F0', glow: '#FFFFFF' },
};

interface ZikirState {
  zikir: number;
  count: number;
  total: number;
  target: Target;
  customTarget?: number;
  mode?: ZikirMode;
  tas?: TasTheme;
}

const SIZE = 252;
const M = SIZE / 2;
const R = 112;
const C = 2 * Math.PI * R;
const BEADS = 33;

export function Zikirmatik() {
  const theme = useTheme();
  const h = useHaptics();
  const { settings } = useSettings();
  const [s, setS] = useState<ZikirState>({ zikir: 0, count: 0, total: 0, target: '33', mode: 'zikirmatik', tas: 'kehribar' });
  const loaded = useRef(false);
  const scale = useSharedValue(1);

  useEffect(() => {
    readJSON<ZikirState>(KEYS.zikir).then((v) => {
      if (v) setS({ mode: 'zikirmatik', tas: 'kehribar', ...v });
      loaded.current = true;
    });
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    const t = setTimeout(() => void writeJSON(KEYS.zikir, s), 400);
    return () => clearTimeout(t);
  }, [s]);

  const mode = s.mode ?? 'zikirmatik';
  const tas = TAS_COLORS[s.tas ?? 'kehribar'];
  const targetN = s.target === 'sinirsiz' ? 0 : s.target === 'ozel' ? Math.max(1, s.customTarget ?? 100) : Number(s.target);
  const z = ZIKIRLER[s.zikir] ?? ZIKIRLER[0];
  const progress = targetN ? (s.count % targetN || (s.count > 0 ? targetN : 0)) / targetN : 0;
  // Son çekilen tane (henüz başlanmadıysa -1)
  const activeBead = s.count === 0 ? -1 : (s.count - 1) % BEADS;
  const ring = mode === 'yuzuk' ? tas.main : theme.accent;

  const press = () => {
    const count = s.count + 1;
    if (targetN && count % targetN === 0) h.heavy();
    else h.tap();
    if (!settings.liteMode) scale.value = withSequence(withTiming(0.94, { duration: 55 }), withTiming(1, { duration: 110 }));
    setS({ ...s, count, total: s.total + 1 });
    addZikir();
  };

  const resetCount = () => {
    h.medium();
    setS({ ...s, count: 0 });
  };

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const counter = (
    <>
      <Txt variant="arabic" className="text-xl" style={{ textAlign: 'center' }}>
        {z.arabic}
      </Txt>
      <Txt allowFontScaling={false} style={{ fontSize: 56 / theme.fontScale, lineHeight: 64 / theme.fontScale, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
        {s.count}
      </Txt>
      <Txt variant="small">{targetN ? `${Math.floor(s.count / targetN)}. tur · hedef ${targetN}` : 'Hedefsiz'}</Txt>
    </>
  );

  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}>
        {ZIKIRLER.map((item, i) => (
          <Chip key={item.id} label={item.label} active={i === s.zikir} onPress={() => setS({ ...s, zikir: i, count: 0 })} />
        ))}
      </ScrollView>

      <Animated.View style={[{ alignSelf: 'center', marginTop: 28, marginBottom: 20 }, style]}>
        <Pressable onPress={press} style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={`${z.label}, say`} accessibilityValue={{ text: String(s.count) }}>
          <Svg width={SIZE} height={SIZE} style={{ position: 'absolute' }}>
            {mode === 'tespih' ? (
              <>
                <Circle cx={M} cy={M} r={R} stroke={tas.main} strokeOpacity={0.35} strokeWidth={1.5} fill="none" />
                {Array.from({ length: BEADS }, (_, i) => {
                  const a = (i / BEADS) * 2 * Math.PI - Math.PI / 2;
                  return <Circle key={i} cx={M + R * Math.cos(a)} cy={M + R * Math.sin(a)} r={i === activeBead ? 10 : 7.5} fill={i <= activeBead ? tas.main : theme.fillStrong} stroke={i === activeBead ? tas.glow : 'none'} strokeWidth={2.5} />;
                })}
                <Rect x={M - 4} y={0} width={8} height={18} rx={4} fill={tas.glow} />
              </>
            ) : (
              <G rotation={-90} origin={`${M}, ${M}`}>
                <Circle cx={M} cy={M} r={R} stroke={ring} strokeOpacity={0.16} strokeWidth={mode === 'yuzuk' ? 18 : 10} fill={theme.glass} />
                {progress > 0 ? <Circle cx={M} cy={M} r={R} stroke={ring} strokeWidth={mode === 'yuzuk' ? 18 : 10} strokeLinecap="round" fill="none" strokeDasharray={`${C} ${C}`} strokeDashoffset={C * (1 - progress)} /> : null}
              </G>
            )}
          </Svg>
          {counter}
        </Pressable>
      </Animated.View>
      <Txt variant="small" className="text-center">
        Saymak için dairenin içine dokun
      </Txt>

      <View className="mt-5 flex-row items-center justify-between">
        <Txt variant="muted">Toplam {s.total.toLocaleString('tr-TR')}</Txt>
        <Pressable onPress={resetCount} disabled={s.count === 0} className="h-11 flex-row items-center px-2" style={{ opacity: s.count === 0 ? 0.4 : 1 }} accessibilityRole="button" accessibilityLabel="Sayacı sıfırla">
          <Icon name="reset" size={18} color={theme.accent} />
          <Txt variant="accent" className="ml-2">
            Sıfırla
          </Txt>
        </Pressable>
      </View>

      <GlassCard className="mt-3">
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
        <Txt variant="muted" className="mb-2 mt-4">
          Görünüm
        </Txt>
        <Segmented<ZikirMode>
          options={[
            { id: 'zikirmatik', label: 'Sade' },
            { id: 'tespih', label: 'Tespih' },
            { id: 'yuzuk', label: 'Halka' },
          ]}
          value={mode}
          onChange={(m) => setS({ ...s, mode: m })}
        />
        {mode !== 'zikirmatik' ? (
          <View className="mt-3 flex-row flex-wrap gap-2">
            {(Object.keys(TAS_COLORS) as TasTheme[]).map((k) => (
              <Chip key={k} label={TAS_COLORS[k].label} color={TAS_COLORS[k].main} active={(s.tas ?? 'kehribar') === k} onPress={() => setS({ ...s, tas: k })} />
            ))}
          </View>
        ) : null}
      </GlassCard>
    </View>
  );
}
