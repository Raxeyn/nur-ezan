import { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import { useSettings } from '@/context/SettingsContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { addZikir } from '@/services/dailyProgress';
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

const SIZE = 200;
const R = 82;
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
  const activeBead = s.count % BEADS;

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

  return (
    <GlassCard>
      <View className="flex-row items-center justify-between">
        <Txt variant="accent">ZİKİRMATİK & TESPİH</Txt>
        <View className="flex-row gap-1.5">
          {(Object.keys(TAS_COLORS) as TasTheme[]).map((k) => (
            <Pressable
              key={k}
              onPress={() => {
                h.select();
                setS({ ...s, tas: k });
              }}
              className="h-5 w-5 rounded-full"
              style={{
                backgroundColor: TAS_COLORS[k].main,
                borderWidth: (s.tas ?? 'kehribar') === k ? 2 : 0,
                borderColor: '#FFFFFF',
              }}
              accessibilityLabel={TAS_COLORS[k].label}
            />
          ))}
        </View>
      </View>

      <View className="mt-3">
        <Segmented<ZikirMode>
          options={[
            { id: 'zikirmatik', label: 'Zikirmatik' },
            { id: 'tespih', label: 'Tespih' },
            { id: 'yuzuk', label: 'Yüzük / Taş' },
          ]}
          value={mode}
          onChange={(m) => {
            h.select();
            setS({ ...s, mode: m });
          }}
        />
      </View>

      <View className="mt-3 flex-row flex-wrap gap-2">
        {ZIKIRLER.map((item, i) => (
          <Pressable
            key={item.id}
            onPress={() => {
              h.select();
              setS({ ...s, zikir: i, count: 0 });
            }}
            className="rounded-full px-3 py-1.5"
            style={{ backgroundColor: i === s.zikir ? theme.accent : theme.fill }}
          >
            <Txt className="text-xs font-semibold" style={{ color: i === s.zikir ? theme.onAccent : theme.text }}>
              {item.label}
            </Txt>
          </Pressable>
        ))}
      </View>

      <View className="mt-5 items-center">
        {mode === 'zikirmatik' ? (
          /* Gerçekçi Dijital El Zikirmatiği Gövdesi */
          <View
            className="items-center rounded-[38px] px-6 py-5"
            style={{
              width: 210,
              backgroundColor: 'rgba(15, 23, 42, 0.9)',
              borderWidth: 2,
              borderColor: tas.main + '88',
            }}
          >
            {/* LCD Ekran */}
            <View
              className="w-full items-center rounded-2xl px-3 py-2.5"
              style={{ backgroundColor: '#1E2923', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.15)' }}
            >
              <Txt className="text-base" style={{ color: '#A7F3D0' }}>
                {z.arabic}
              </Txt>
              <Txt className="mt-0.5 text-4xl font-bold" style={{ color: '#ECFDF5', fontVariant: ['tabular-nums'] }}>
                {String(s.count).padStart(4, '0')}
              </Txt>
              <Txt variant="small" style={{ color: '#6EE7B7', fontSize: 10 }}>
                {targetN ? `TUR ${Math.floor(s.count / targetN)} · HEDEF ${targetN}` : 'SERBEST MOD'}
              </Txt>
            </View>

            {/* Küçük Sıfırlama + Büyük Sayma Tuşu */}
            <View className="mt-4 w-full flex-row items-center justify-end pr-2">
              <Pressable
                onPress={resetCount}
                className="h-7 w-7 items-center justify-center rounded-full"
                style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}
                accessibilityLabel="Sıfırla"
              >
                <Txt style={{ fontSize: 9, color: theme.textMuted }}>0</Txt>
              </Pressable>
            </View>

            <Animated.View style={style}>
              <Pressable
                onPress={press}
                accessibilityLabel="Zikir say"
                className="mt-1 h-24 w-24 items-center justify-center rounded-full"
                style={{
                  backgroundColor: tas.main,
                  borderWidth: 4,
                  borderColor: tas.glow,
                }}
              >
                <Txt className="text-xs font-bold" style={{ color: theme.onAccent }}>
                  BAS
                </Txt>
              </Pressable>
            </Animated.View>
          </View>
        ) : mode === 'tespih' ? (
          /* 33 Tanecikli İnteraktif Tespih */
          <Animated.View style={style}>
            <Pressable onPress={press} accessibilityLabel="Tespih çek" style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={SIZE} height={SIZE} style={{ position: 'absolute' }}>
                <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke="rgba(255,255,255,0.16)" strokeWidth={1.5} fill="none" />
                {Array.from({ length: BEADS }, (_, i) => {
                  const angle = ((i / BEADS) * 2 * Math.PI) - Math.PI / 2;
                  const bx = SIZE / 2 + R * Math.cos(angle);
                  const by = SIZE / 2 + R * Math.sin(angle);
                  const passed = i < activeBead;
                  const current = i === activeBead;
                  return (
                    <Circle
                      key={i}
                      cx={bx}
                      cy={by}
                      r={current ? 7 : 5}
                      fill={current ? tas.glow : passed ? tas.main : 'rgba(255,255,255,0.22)'}
                      stroke={current ? tas.main : 'none'}
                      strokeWidth={2}
                    />
                  );
                })}
                {/* İmame */}
                <Rect x={SIZE / 2 - 4} y={4} width={8} height={14} rx={3} fill={tas.main} />
                <Line x1={SIZE / 2} y1={0} x2={SIZE / 2} y2={5} stroke={tas.glow} strokeWidth={2} />
              </Svg>
              <Txt className="text-lg">{z.arabic}</Txt>
              <Txt className="text-4xl font-bold" style={{ fontVariant: ['tabular-nums'] }}>
                {s.count}
              </Txt>
              <Txt variant="small">{targetN ? `${Math.floor(s.count / targetN)} tur · hedef ${targetN}` : 'tıkla ve çek'}</Txt>
            </Pressable>
          </Animated.View>
        ) : (
          /* Yüzük / Doğal Taş Halkası */
          <Animated.View style={style}>
            <Pressable onPress={press} accessibilityLabel="Zikir say" style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={SIZE} height={SIZE} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
                <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke="rgba(255,255,255,0.08)" strokeWidth={12} fill={tas.main + '18'} />
                {targetN ? (
                  <Circle
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={R}
                    stroke={tas.main}
                    strokeWidth={12}
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={`${C} ${C}`}
                    strokeDashoffset={C * (1 - progress)}
                  />
                ) : null}
              </Svg>
              <Txt className="text-xl">{z.arabic}</Txt>
              <Txt className="text-5xl font-bold" style={{ fontVariant: ['tabular-nums'] }}>
                {s.count}
              </Txt>
              <Txt variant="small">{targetN ? `${Math.floor(s.count / targetN)} tur · hedef ${targetN}` : 'dokun ve say'}</Txt>
            </Pressable>
          </Animated.View>
        )}
      </View>

      <View className="mt-4">
        <Segmented<Target>
          options={[
            { id: '33', label: '33' },
            { id: '99', label: '99' },
            { id: 'ozel', label: 'Özel' },
            { id: 'sinirsiz', label: '∞' },
          ]}
          value={s.target}
          onChange={(target) => setS({ ...s, target, count: 0 })}
        />
        {s.target === 'ozel' ? (
          <View className="mt-2.5 flex-row items-center justify-between rounded-2xl px-3 py-2" style={{ backgroundColor: theme.fill }}>
            <Txt variant="small">Hedef sayı gir:</Txt>
            <TextInput
              value={String(s.customTarget ?? 100)}
              onChangeText={(txt) => {
                const n = parseInt(txt.replace(/\D/g, ''), 10);
                setS({ ...s, customTarget: Number.isNaN(n) ? 1 : Math.min(99999, Math.max(1, n)) });
              }}
              keyboardType="number-pad"
              maxLength={5}
              className="w-24 rounded-xl px-3 py-1 text-right font-bold"
              style={{ color: theme.accent, backgroundColor: 'rgba(0,0,0,0.25)' }}
            />
          </View>
        ) : null}
      </View>
      <View className="mt-3 flex-row items-center justify-between">
        <Txt variant="small">Toplam: {s.total}</Txt>
        <Pressable onPress={resetCount}>
          <Txt variant="small" style={{ color: theme.accent }}>
            Sıfırla
          </Txt>
        </Pressable>
      </View>
    </GlassCard>
  );
}
