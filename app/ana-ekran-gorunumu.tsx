import { useState, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { HomeHero } from '@/components/home/HomeHero';
import { Icon } from '@/components/Icon';
import { SettingRow } from '@/components/SettingRow';
import { GlassCard } from '@/components/GlassCard';
import { Springy } from '@/components/Springy';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { FREE_HOME_VIEWS, HOME_VIEWS } from '@/constants/homeViews';
import { usePremium } from '@/context/PremiumContext';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotion } from '@/hooks/useMotion';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { getCurrentAndNext } from '@/services/prayerTimeService';
import { router } from 'expo-router';

const GAP = 14;
/** Önizleme bu genişlikte çizilip karta sığacak kadar küçültülür */
const DRAW_WIDTH = 352;
const DRAW_HEIGHT = 440;

/** Görünümü küçültür; karttan kısaysa dikeyde ortalar. */
function Preview({ scale, children }: { scale: number; children: ReactNode }) {
  const [h, setH] = useState(DRAW_HEIGHT);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(e) => setH(e.nativeEvent.layout.height)}
      style={{ position: 'absolute', left: 9, top: 9 + Math.max(0, ((DRAW_HEIGHT - h) * scale) / 2), width: DRAW_WIDTH, transform: [{ scale }], transformOrigin: 'top left' }}
    >
      {children}
    </View>
  );
}

export default function AnaEkranGorunumuScreen() {
  const { settings, update } = useSettings();
  const { can } = usePremium();
  const { days, today } = usePrayer();
  const theme = useTheme();
  const h = useHaptics();
  const motion = useMotion();
  const { width } = useWindowDimensions();
  const { current, next } = getCurrentAndNext(days, useNow(60000));
  const tile = Math.floor((width - 36 - GAP) / 2);
  const scale = (tile - 20) / DRAW_WIDTH;

  return (
    <SubScreen title="Ana ekran görünümü" subtitle="Dokunduğun görünüm hemen uygulanır. Renkler seçili temandan gelir.">
      <View className="mt-5 flex-row flex-wrap" style={{ gap: GAP }}>
        {HOME_VIEWS.map((v) => {
          const active = settings.homeView === v.id;
          const locked = !can('gorunum') && !FREE_HOME_VIEWS.includes(v.id);
          return (
            <Springy
              key={v.id}
              testID={`gorunum-${v.id}`}
              outer={{ width: tile }}
              onPress={() => {
                h.select();
                if (locked) {
                  router.push('/premium');
                  return;
                }
                update({ homeView: v.id });
              }}
              accessibilityRole="radio"
              accessibilityLabel={`${v.label}: ${v.hint}${locked ? ', Premium' : ''}`}
              accessibilityState={{ checked: active }}
            >
              <View style={{ height: DRAW_HEIGHT * scale + 20, padding: active ? 8 : 9, borderRadius: 24, overflow: 'hidden', borderWidth: active ? 2 : 1, borderColor: active ? theme.accent : theme.glassBorder, backgroundColor: theme.bg }}>
                <Preview scale={scale}>
                  <HomeHero view={v.id} width={DRAW_WIDTH} today={today} current={current} next={next} lite preview />
                </Preview>
                {active ? (
                  <Animated.View entering={motion ? ZoomIn.springify().damping(13) : undefined} style={{ position: 'absolute', right: 8, bottom: 8, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.accent }}>
                    <Icon name="checkmark" size={18} color={theme.onAccent} />
                  </Animated.View>
                ) : null}
              </View>
              <Txt className="mt-2 font-semibold" numberOfLines={1} style={{ color: active ? theme.accent : theme.text }}>
                {v.label}
              </Txt>
              <Txt variant="small">{locked ? 'Premium' : v.hint}</Txt>
            </Springy>
          );
        })}
      </View>
      <GlassCard className="mt-7" dense>
        <SettingRow icon="color-palette-outline" title="Tema ve renkler" subtitle="Her görünüm bütün temalarla çalışır" onPress={() => router.push('/tema-ayar')} />
      </GlassCard>
    </SubScreen>
  );
}
