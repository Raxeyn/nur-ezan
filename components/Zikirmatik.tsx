import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { useSettings } from '@/context/SettingsContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { KEYS, readJSON, writeJSON } from '@/services/storage';
import { GlassCard } from './GlassCard';
import { Segmented } from './Segmented';
import { Txt } from './Txt';

const ZIKIRLER = [
  { id: 'subhanallah', label: 'Sübhânallah', arabic: 'سُبْحَانَ اللَّهِ' },
  { id: 'elhamdulillah', label: 'Elhamdülillah', arabic: 'الْحَمْدُ لِلَّهِ' },
  { id: 'allahuekber', label: 'Allâhü ekber', arabic: 'اللَّهُ أَكْبَرُ' },
  { id: 'kelimetevhid', label: 'Lâ ilâhe illallah', arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ' },
  { id: 'estagfirullah', label: 'Estağfirullah', arabic: 'أَسْتَغْفِرُ اللَّهَ' },
];

type Target = '33' | '99' | 'sinirsiz';
interface ZikirState {
  zikir: number;
  count: number;
  total: number;
  target: Target;
}

const SIZE = 190;
const R = 84;
const C = 2 * Math.PI * R;

export function Zikirmatik() {
  const theme = useTheme();
  const h = useHaptics();
  const { settings } = useSettings();
  const [s, setS] = useState<ZikirState>({ zikir: 0, count: 0, total: 0, target: '33' });
  const loaded = useRef(false);
  const scale = useSharedValue(1);

  useEffect(() => {
    readJSON<ZikirState>(KEYS.zikir).then((v) => {
      if (v) setS(v);
      loaded.current = true;
    });
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    const t = setTimeout(() => void writeJSON(KEYS.zikir, s), 400);
    return () => clearTimeout(t);
  }, [s]);

  const targetN = s.target === 'sinirsiz' ? 0 : Number(s.target);
  const z = ZIKIRLER[s.zikir] ?? ZIKIRLER[0];
  const progress = targetN ? (s.count % targetN || (s.count > 0 ? targetN : 0)) / targetN : 0;

  const press = () => {
    const count = s.count + 1;
    if (targetN && count % targetN === 0) h.heavy();
    else h.tap();
    if (!settings.liteMode) scale.value = withSequence(withTiming(0.94, { duration: 60 }), withTiming(1, { duration: 120 }));
    setS({ ...s, count, total: s.total + 1 });
  };

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <GlassCard>
      <Txt variant="accent">ZİKİRMATİK</Txt>
      <View className="mt-3 flex-row flex-wrap gap-2">
        {ZIKIRLER.map((item, i) => (
          <Pressable
            key={item.id}
            onPress={() => {
              h.select();
              setS({ ...s, zikir: i, count: 0 });
            }}
            className="rounded-full px-3 py-1.5"
            style={{ backgroundColor: i === s.zikir ? theme.accent : 'rgba(255,255,255,0.07)' }}
          >
            <Txt className="text-xs font-semibold" style={{ color: i === s.zikir ? '#1A1206' : theme.text }}>
              {item.label}
            </Txt>
          </Pressable>
        ))}
      </View>

      <View className="mt-4 items-center">
        <Animated.View style={style}>
          <Pressable onPress={press} accessibilityLabel="Zikir say" style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={SIZE} height={SIZE} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
              <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke="rgba(255,255,255,0.08)" strokeWidth={10} fill={theme.accent + '14'} />
              {targetN ? (
                <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={theme.accent} strokeWidth={10} strokeLinecap="round" fill="none" strokeDasharray={`${C} ${C}`} strokeDashoffset={C * (1 - progress)} />
              ) : null}
            </Svg>
            <Txt className="text-xl">{z.arabic}</Txt>
            <Txt className="text-5xl font-bold" style={{ fontVariant: ['tabular-nums'] }}>
              {s.count}
            </Txt>
            <Txt variant="small">{targetN ? `${Math.floor(s.count / targetN)} tur · hedef ${targetN}` : 'dokun ve say'}</Txt>
          </Pressable>
        </Animated.View>
      </View>

      <View className="mt-4">
        <Segmented<Target>
          options={[
            { id: '33', label: '33' },
            { id: '99', label: '99' },
            { id: 'sinirsiz', label: '∞' },
          ]}
          value={s.target}
          onChange={(target) => setS({ ...s, target, count: 0 })}
        />
      </View>
      <View className="mt-3 flex-row items-center justify-between">
        <Txt variant="small">Toplam: {s.total}</Txt>
        <Pressable
          onPress={() => {
            h.medium();
            setS({ ...s, count: 0 });
          }}
        >
          <Txt variant="small" style={{ color: theme.accent }}>
            Sıfırla
          </Txt>
        </Pressable>
      </View>
    </GlassCard>
  );
}
