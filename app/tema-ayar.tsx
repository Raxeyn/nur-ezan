import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, View } from 'react-native';
import { Chip } from '@/components/Chip';
import { GlassCard } from '@/components/GlassCard';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { ACCENT_OPTIONS, ACCENTS, CUSTOM_THEMES, FONT_SCALES, PALETTES, type AccentId, type AppThemeId, type FontScaleId, type Palette, type ThemePeriod } from '@/constants/theme';
import { useSettings } from '@/context/SettingsContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';

const PERIODS: ThemePeriod[] = ['imsak', 'ogle', 'ikindi', 'aksam', 'yatsi'];
const MAIN_THEMES: { id: AppThemeId; title: string; note: string }[] = [
  { id: 'vakit', title: 'Vakte Göre', note: 'Seher · Gündüz · İkindi · Akşam · Gece' },
  { id: 'koyu', title: 'Koyu', note: 'Sade koyu gri' },
  { id: 'acik', title: 'Açık', note: 'Gün ışığında rahat okuma' },
  { id: 'amoled', title: 'AMOLED Siyah', note: 'Saf siyah, pil dostu' },
];
const CLASSIC: AppThemeId[] = ['gece', 'yesil', 'ravza', 'kehribar'];

function ThemeTile({ id, title, note, active, onPress }: { id: AppThemeId; title: string; note: string; active: boolean; onPress: () => void }) {
  const theme = useTheme();
  const h = useHaptics();
  const auto = id === 'vakit';
  const p: Palette | undefined = auto ? undefined : CUSTOM_THEMES[id as keyof typeof CUSTOM_THEMES];
  const light = p?.mode === 'light';
  return (
    <Pressable
      onPress={() => {
        h.select();
        onPress();
      }}
      style={{ width: '48.5%' }}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <View style={{ borderRadius: 20, borderWidth: 2, borderColor: active ? theme.accent : theme.glassBorder, overflow: 'hidden' }}>
        {auto ? (
          <LinearGradient colors={PERIODS.map((k) => PALETTES[k].gradient[1]) as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 78, padding: 10, justifyContent: 'flex-end' }}>
            <View className="flex-row gap-1">
              {PERIODS.map((k) => (
                <View key={k} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: PALETTES[k].accent }} />
              ))}
            </View>
          </LinearGradient>
        ) : (
          <LinearGradient colors={p!.gradient} start={{ x: 0.15, y: 0 }} end={{ x: 0.85, y: 1 }} style={{ height: 78, padding: 10, justifyContent: 'space-between' }}>
            <View style={{ width: 34, height: 6, borderRadius: 3, backgroundColor: p!.accent }} />
            <View style={{ height: 22, borderRadius: 8, backgroundColor: p!.glass, borderWidth: 1, borderColor: p!.glassBorder }} />
          </LinearGradient>
        )}
        <View style={{ padding: 10, backgroundColor: theme.fill }}>
          <View className="flex-row items-center">
            <Txt className="flex-1 text-sm font-semibold">{title}</Txt>
            {active ? <Ionicons name="checkmark-circle" size={18} color={theme.accent} /> : null}
          </View>
          <Txt variant="small" className="mt-0.5" numberOfLines={2}>
            {light ? 'Parlak ortam için · ' : ''}
            {note}
          </Txt>
        </View>
      </View>
    </Pressable>
  );
}

export default function TemaAyarScreen() {
  const { settings, update } = useSettings();
  const theme = useTheme();
  const h = useHaptics();

  return (
    <SubScreen title="Tema Düzenle" subtitle="Görünüm, vurgu rengi ve yazı boyutu. Değişiklikler anında uygulanır ve kaydedilir.">
      <Section title="Tema">
        <View className="flex-row flex-wrap justify-between" style={{ rowGap: 10 }}>
          {MAIN_THEMES.map((t) => (
            <ThemeTile key={t.id} id={t.id} title={t.title} note={t.note} active={settings.appTheme === t.id} onPress={() => update({ appTheme: t.id })} />
          ))}
        </View>
        {settings.appTheme === 'vakit' ? (
          <Txt variant="small" className="mt-3">
            Şu an: {theme.label} tonu. Tema, vakit değiştikçe kendiliğinden geçiş yapar.
          </Txt>
        ) : null}
        <Txt variant="small" className="mb-2 mt-4">
          Klasik renkli temalar
        </Txt>
        <View className="flex-row flex-wrap gap-2">
          {CLASSIC.map((id) => (
            <Chip key={id} label={CUSTOM_THEMES[id as keyof typeof CUSTOM_THEMES].label} color={CUSTOM_THEMES[id as keyof typeof CUSTOM_THEMES].gradient[2]} active={settings.appTheme === id} onPress={() => update({ appTheme: id })} />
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
