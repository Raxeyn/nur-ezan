import { Pressable, useWindowDimensions, View } from 'react-native';
import { HomeHero } from '@/components/home/HomeHero';
import { Icon } from '@/components/Icon';
import { SettingRow } from '@/components/SettingRow';
import { GlassCard } from '@/components/GlassCard';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { HOME_VIEWS } from '@/constants/homeViews';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { getCurrentAndNext } from '@/services/prayerTimeService';
import { router } from 'expo-router';

const GAP = 14;
/** Önizleme bu genişlikte çizilip karta sığacak kadar küçültülür */
const DRAW_WIDTH = 352;
const DRAW_HEIGHT = 440;

export default function AnaEkranGorunumuScreen() {
  const { settings, update } = useSettings();
  const { days, today } = usePrayer();
  const theme = useTheme();
  const h = useHaptics();
  const { width } = useWindowDimensions();
  const { current, next } = getCurrentAndNext(days, useNow(60000));
  const tile = Math.floor((width - 36 - GAP) / 2);
  const scale = (tile - 20) / DRAW_WIDTH;

  return (
    <SubScreen title="Ana ekran görünümü" subtitle="Dokunduğun görünüm hemen uygulanır. Renkler seçili temandan gelir.">
      <View className="mt-5 flex-row flex-wrap" style={{ gap: GAP }}>
        {HOME_VIEWS.map((v) => {
          const active = settings.homeView === v.id;
          return (
            <Pressable
              key={v.id}
              testID={`gorunum-${v.id}`}
              style={{ width: tile }}
              onPress={() => {
                h.select();
                update({ homeView: v.id });
              }}
              accessibilityRole="radio"
              accessibilityLabel={`${v.label}: ${v.hint}`}
              accessibilityState={{ checked: active }}
            >
              <View style={{ height: DRAW_HEIGHT * scale + 20, padding: 9, borderRadius: 24, overflow: 'hidden', borderWidth: active ? 2 : 1, borderColor: active ? theme.accent : theme.glassBorder, backgroundColor: theme.bg }}>
                <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: DRAW_WIDTH, transform: [{ scale }], transformOrigin: 'top left' }}>
                  <HomeHero view={v.id} width={DRAW_WIDTH} today={today} current={current} next={next} lite preview />
                </View>
                {active ? (
                  <View style={{ position: 'absolute', right: 8, bottom: 8, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.accent }}>
                    <Icon name="checkmark" size={18} color={theme.onAccent} />
                  </View>
                ) : null}
              </View>
              <Txt className="mt-2 font-semibold" numberOfLines={1} style={{ color: active ? theme.accent : theme.text }}>
                {v.label}
              </Txt>
              <Txt variant="small">{v.hint}</Txt>
            </Pressable>
          );
        })}
      </View>
      <GlassCard className="mt-7" dense>
        <SettingRow icon="color-palette-outline" title="Tema ve renkler" subtitle="Her görünüm bütün temalarla çalışır" onPress={() => router.push('/tema-ayar')} />
      </GlassCard>
    </SubScreen>
  );
}
