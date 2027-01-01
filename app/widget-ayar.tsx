import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, View, useWindowDimensions } from 'react-native';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
import { SettingRow } from '@/components/SettingRow';
import { Springy } from '@/components/Springy';
import { Stepper } from '@/components/Stepper';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { FONT_SCALES, type FontScaleId } from '@/constants/theme';
import { WIDGETS } from '@/constants/widgets';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { isWidgetModuleAvailable, pinWidget, widgetPreview } from '@/modules/nur-widget';
import { HAS_LOCK_SCREEN } from '@/services/magaza';
import { DEFAULT_WIDGET, type WidgetSettings } from '@/services/settings';
import { syncWidgetData } from '@/services/widgetService';
import { WIDGET_LOOKS } from '@/services/widgetStyle';

const GAP = 12;
const WALLPAPER = ['#2B4A63', '#6F7F9B', '#C79A7A'] as const;

/** Widget galerisi: önizlemeler telefondaki gerçek çizimdir; dokununca ana ekrana eklenir. */
export default function WidgetAyarScreen() {
  const { settings, update } = useSettings();
  const { days, location } = usePrayer();
  const theme = useTheme();
  const h = useHaptics();
  const { width } = useWindowDimensions();
  const w = settings.widget;
  const set = (patch: Partial<WidgetSettings>) => update({ widget: { ...w, ...patch } });
  const [shots, setShots] = useState<Partial<Record<string, string>>>({});
  const [failed, setFailed] = useState(!isWidgetModuleAvailable);

  // Ayar değişince önce veri yazılır, sonra her widget yeniden çizdirilir
  useEffect(() => {
    if (!isWidgetModuleAvailable) return;
    let alive = true;
    const t = setTimeout(async () => {
      await syncWidgetData(days, settings, location.label);
      for (const { kind } of WIDGETS) {
        const uri = await widgetPreview(kind);
        if (!alive) return;
        if (uri) setShots((s) => ({ ...s, [kind]: uri }));
        setFailed(!uri);
      }
    }, 150);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [days, settings, location.label]);

  const add = (kind: string, label: string) => {
    h.tap();
    if (!pinWidget(kind)) Alert.alert(label, "Ana ekranda boş bir yere uzun bas, Widget'lar bölümünden Taha'yı bul ve bu widget'ı sürükle.");
  };

  const full = width - 36;
  return (
    <SubScreen title="Widget'lar" subtitle="Beğendiğine dokun, ana ekranına ekle.">
      <View className="mt-5 flex-row flex-wrap" style={{ gap: GAP }}>
        {WIDGETS.map((x) => {
          const tile = x.w > 200 ? full : Math.floor((full - GAP) / 2);
          const inner = tile - 24;
          return (
            <Springy key={x.kind} testID={`widget-${x.kind}`} outer={{ width: tile }} onPress={() => add(x.kind, x.label)} accessibilityRole="button" accessibilityLabel={`${x.label}: ${x.hint}. Ana ekrana ekle`}>
              <LinearGradient colors={WALLPAPER} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 12, borderRadius: 28, overflow: 'hidden' }}>
                {shots[x.kind] ? (
                  <Image source={{ uri: shots[x.kind] }} style={{ width: inner, height: (inner * x.h) / x.w }} accessible={false} />
                ) : (
                  <View style={{ width: inner, height: (inner * x.h) / x.w, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.25)', alignItems: 'center', justifyContent: 'center' }}>
                    {failed ? (
                      <Txt variant="small" style={{ color: '#FFFFFFB0' }}>
                        Önizleme yok
                      </Txt>
                    ) : (
                      <ActivityIndicator color="#FFFFFFB0" />
                    )}
                  </View>
                )}
              </LinearGradient>
              <View className="mb-2 mt-2 flex-row items-center px-1">
                <View className="flex-1">
                  <Txt className="font-semibold" numberOfLines={1}>
                    {x.label}
                  </Txt>
                  <Txt variant="small" numberOfLines={2}>
                    {x.hint}
                  </Txt>
                </View>
                <Icon name="add" size={20} color={theme.accent} />
              </View>
            </Springy>
          );
        })}
      </View>

      <Section title="Renk" hint={w.look === 'tema' ? 'Uygulamanın temasını değiştirince widget’lar da değişir.' : undefined}>
        <View className="flex-row flex-wrap gap-2">
          {WIDGET_LOOKS.map((l) => (
            <Chip key={l.id} label={l.label} color={l.colors?.[0] ?? theme.gradient[1]} active={w.look === l.id} onPress={() => set({ look: l.id, ...(l.id === 'cam' ? { opacity: 45 } : w.look === 'cam' ? { opacity: 100 } : null) })} />
          ))}
        </View>
        <Txt variant="small" className="mb-2 mt-5">
          Zemin yoğunluğu
        </Txt>
        <Stepper value={w.opacity} min={0} max={100} step={5} unit="%" onChange={(v) => set({ opacity: v })} />
      </Section>

      <Section title="Yazı ve sayaç">
        <Segmented<FontScaleId> options={FONT_SCALES.map((f) => ({ id: f.id, label: f.label }))} value={w.textScale} onChange={(v) => set({ textScale: v })} />
        <SettingRow icon="timer-outline" title="Canlı geri sayım" subtitle="Kapalıyken yalnızca vaktin saati görünür" value={w.showCountdown} onValueChange={(v) => set({ showCountdown: v })} />
      </Section>

      {Platform.OS === 'android' && HAS_LOCK_SCREEN ? (
        <Section title="Kilit ekranı" dense>
          <SettingRow icon="lock-screen" title="Vakti kilit ekranında göster" subtitle="Widget'lar ana ekran içindir; kilit ekranı buradan açılır" onPress={() => router.push('/kilit-ekrani')} />
        </Section>
      ) : null}
      <Button className="mt-6" variant="ghost" icon="reset" label="Varsayılana dön" onPress={() => update({ widget: { ...DEFAULT_WIDGET } })} />
    </SubScreen>
  );
}
