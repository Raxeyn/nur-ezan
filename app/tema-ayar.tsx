import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { GlassCard } from '@/components/GlassCard';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { ACCENT_OPTIONS, ACCENTS, CUSTOM_THEMES, DARK_THEME_IDS, FONT_SCALES, LIGHT_THEME_IDS, PALETTES, THEME_OPTIONS, type AccentId, type AppThemeId, type FontScaleId, type ThemePeriod } from '@/constants/theme';
import { useSettings } from '@/context/SettingsContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';

const PERIODS: ThemePeriod[] = ['imsak', 'ogle', 'ikindi', 'aksam', 'yatsi'];
type ThemeGroup = 'koyu' | 'acik';

/** Küçük tema kartı: temanın kendi zemini, vurgusu ve örnek satırlarıyla. */
function ThemeTile({ id, active, onPress }: { id: Exclude<AppThemeId, 'vakit'>; active: boolean; onPress: () => void }) {
  const theme = useTheme();
  const h = useHaptics();
  const p = CUSTOM_THEMES[id];
  return (
    <Pressable
      onPress={() => {
        h.select();
        onPress();
      }}
      style={{ width: '31.5%' }}
      accessibilityRole="button"
      accessibilityLabel={`${p.label} teması`}
      accessibilityState={{ selected: active }}
    >
      <View style={{ borderRadius: 18, borderWidth: 2, borderColor: active ? theme.accent : theme.glassBorder, overflow: 'hidden' }}>
        <LinearGradient colors={p.gradient} start={{ x: 0.15, y: 0 }} end={{ x: 0.85, y: 1 }} style={{ height: 84, padding: 9, justifyContent: 'space-between' }}>
          <View className="flex-row items-center justify-between">
            <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: p.accent }} />
            {active ? <Ionicons name="checkmark-circle" size={18} color={p.accent} /> : null}
          </View>
          <View style={{ borderRadius: 8, padding: 7, gap: 4, backgroundColor: p.glass, borderWidth: 1, borderColor: p.glassBorder }}>
            <View style={{ width: '72%', height: 4, borderRadius: 2, backgroundColor: p.text }} />
            <View style={{ width: '46%', height: 4, borderRadius: 2, backgroundColor: p.accent }} />
          </View>
        </LinearGradient>
      </View>
      <Txt className="mt-1.5 text-center text-xs font-semibold" numberOfLines={1} style={{ color: active ? theme.accent : theme.text }}>
        {p.label}
      </Txt>
    </Pressable>
  );
}

export default function TemaAyarScreen() {
  const { settings, update } = useSettings();
  const theme = useTheme();
  const h = useHaptics();
  const [group, setGroup] = useState<ThemeGroup>(theme.mode === 'light' ? 'acik' : 'koyu');
  const auto = settings.appTheme === 'vakit';
  const ids = group === 'acik' ? LIGHT_THEME_IDS : DARK_THEME_IDS;

  return (
    <SubScreen title="Tema Düzenle" subtitle="Görünüm, vurgu rengi ve yazı boyutu. Değişiklikler anında uygulanır ve kaydedilir.">
      <Section title="Otomatik">
        <Pressable
          onPress={() => {
            h.select();
            update({ appTheme: 'vakit' });
          }}
          accessibilityRole="button"
          accessibilityState={{ selected: auto }}
        >
          <LinearGradient
            colors={PERIODS.map((k) => PALETTES[k].gradient[1]) as [string, string, ...string[]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{ borderRadius: 18, borderWidth: 2, borderColor: auto ? theme.accent : theme.glassBorder, padding: 14 }}
          >
            <View className="flex-row items-center justify-between">
              <Txt className="text-base font-semibold" style={{ color: '#F7F1E3' }}>
                Vakte Göre
              </Txt>
              {auto ? <Ionicons name="checkmark-circle" size={20} color={PALETTES.imsak.accent} /> : null}
            </View>
            <Txt variant="small" className="mt-1" style={{ color: 'rgba(247,241,227,0.85)' }}>
              {auto ? `Şu an ${theme.label} tonu · vakit değiştikçe kendiliğinden geçer` : 'Seher · Gündüz · İkindi · Akşam · Gece'}
            </Txt>
          </LinearGradient>
        </Pressable>
      </Section>

      <Section title={`Temalar · ${THEME_OPTIONS.length - 1}`}>
        <Segmented<ThemeGroup>
          options={[
            { id: 'koyu', label: `Koyu (${DARK_THEME_IDS.length})` },
            { id: 'acik', label: `Açık (${LIGHT_THEME_IDS.length})` },
          ]}
          value={group}
          onChange={setGroup}
        />
        <View className="mt-4 flex-row flex-wrap" style={{ rowGap: 14, columnGap: '2.75%' }}>
          {ids.map((id) => (
            <ThemeTile key={id} id={id} active={settings.appTheme === id} onPress={() => update({ appTheme: id })} />
          ))}
        </View>
      </Section>

      <Section title="Vurgu Rengi" hint="Düğmeler, geri sayım halkası, simgeler ve widget vurgusu bu rengi kullanır. Açık temada kontrast için daha koyu ton uygulanır.">
        <View className="flex-row flex-wrap gap-3">
          {ACCENT_OPTIONS.map((a) => {
            const active = settings.accent === a.id;
            const color = a.id === 'otomatik' ? undefined : ACCENTS[a.id as Exclude<AccentId, 'otomatik'>][theme.mode].accent;
            return (
              <Pressable
                key={a.id}
                onPress={() => {
                  h.select();
                  update({ accent: a.id });
                }}
                className="items-center"
                style={{ width: 68 }}
                accessibilityRole="button"
                accessibilityLabel={`${a.label} vurgu rengi`}
                accessibilityState={{ selected: active }}
              >
                <View
                  className="h-11 w-11 items-center justify-center rounded-full"
                  style={{ backgroundColor: color ?? theme.fill, borderWidth: active ? 3 : 1, borderColor: active ? theme.text : theme.glassBorder }}
                >
                  {a.id === 'otomatik' ? <Ionicons name="color-wand-outline" size={20} color={theme.text} /> : active ? <Ionicons name="checkmark" size={20} color={theme.mode === 'light' ? '#FFFFFF' : '#1A1206'} /> : null}
                </View>
                <Txt variant="small" className="mt-1" style={{ color: active ? theme.text : theme.textMuted }}>
                  {a.label}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </Section>

      <Section title="Yazı Boyutu">
        <Segmented<FontScaleId> options={FONT_SCALES.map((f) => ({ id: f.id, label: f.label }))} value={settings.fontScale} onChange={(v) => update({ fontScale: v })} />
        <GlassCard className="mt-3" highlight>
          <Txt variant="accent">ÖRNEK</Txt>
          <Txt className="mt-1 text-base font-semibold">Öğle vaktine 02:14:09 kaldı</Txt>
          <Txt variant="muted" className="mt-1">
            Namaz vakitleri, ayetler ve dualar bu boyutta gösterilir.
          </Txt>
        </GlassCard>
      </Section>

      <Pressable
        onPress={() => update({ appTheme: 'vakit', accent: 'otomatik', fontScale: 'normal' })}
        className="mt-5 items-center py-2"
        accessibilityRole="button"
      >
        <Txt variant="accent">Varsayılan temaya dön</Txt>
      </Pressable>
    </SubScreen>
  );
}
