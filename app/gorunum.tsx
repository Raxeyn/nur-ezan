import { router } from 'expo-router';
import { View } from 'react-native';
import { Icon, type IconName } from '@/components/Icon';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
import { SettingRow } from '@/components/SettingRow';
import { SubScreen } from '@/components/SubScreen';
import { HOME_VIEWS } from '@/constants/homeViews';
import { THEME_OPTIONS } from '@/constants/theme';
import { useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/hooks/useTheme';
import { HOME_SECTIONS, type GlassStyle, type HomeSectionId, type IconStyle } from '@/services/settings';

const SAMPLE: IconName[] = ['mosque', 'moon-star', 'tesbih', 'kaaba', 'book-outline', 'notifications-outline', 'heart-outline'];
const SECTION_ICONS: Record<HomeSectionId, IconName> = { kisayol: 'grid-outline', bugun: 'checkmark-circle-outline', gunun: 'book-outline', taha: 'moon-star', hedef: 'star-outline', kart: 'image-outline' };

/** Uygulamanın görünümüyle ilgili her şey tek yerde. */
export default function GorunumScreen() {
  const { settings, update } = useSettings();
  const theme = useTheme();
  const toggle = (id: HomeSectionId, on: boolean) => update({ homeSections: HOME_SECTIONS.map((s) => s.id).filter((x) => (x === id ? on : settings.homeSections.includes(x))) });

  return (
    <SubScreen title="Görünümü özelleştir" subtitle="Seçimlerin hemen uygulanır.">
      <Section title="Tasarım" dense>
        <SettingRow icon="mosque" title="Vakit görünümü" subtitle={`${HOME_VIEWS.find((v) => v.id === settings.homeView)?.label}, ${HOME_VIEWS.length} seçenek`} onPress={() => router.push('/ana-ekran-gorunumu')} />
        <SettingRow icon="color-palette-outline" title="Tema ve renkler" subtitle={THEME_OPTIONS.find((t) => t.id === settings.appTheme)?.label} onPress={() => router.push('/tema-ayar')} />
        <SettingRow icon="grid-outline" title="Widget'lar" subtitle="13 tasarım, ana ekranına ekle" onPress={() => router.push('/widget-ayar')} />
      </Section>

      <Section title="Simgeler">
        <View className="mb-4 flex-row justify-between px-1">
          {SAMPLE.map((n) => (
            <Icon key={n} name={n} size={27} color={theme.accent} />
          ))}
        </View>
        <Segmented<IconStyle>
          options={[
            { id: 'cizgi', label: 'Çizgi' },
            { id: 'ikiton', label: 'İki ton' },
            { id: 'dolu', label: 'Dolgun' },
          ]}
          value={settings.iconStyle}
          onChange={(iconStyle) => update({ iconStyle })}
        />
      </Section>

      <Section title="Düğmeler ve kartlar">
        <Segmented<GlassStyle>
          options={[
            { id: 'cam', label: 'Parlak cam' },
            { id: 'sade', label: 'Mat' },
          ]}
          value={settings.glass}
          onChange={(glass) => update({ glass })}
        />
      </Section>

      <Section title="Ana ekranda görünsün" dense hint="Kapattığın bölümler silinmez, istediğinde geri açabilirsin.">
        <SettingRow icon="hand-right-outline" title="Karşılama" subtitle="Günaydın, iyi akşamlar" value={settings.greetingEnabled} onValueChange={(v) => update({ greetingEnabled: v })} />
        {HOME_SECTIONS.map((s) => (
          <SettingRow key={s.id} icon={SECTION_ICONS[s.id]} title={s.label} subtitle={s.hint} value={settings.homeSections.includes(s.id)} onValueChange={(v) => toggle(s.id, v)} />
        ))}
      </Section>
    </SubScreen>
  );
}
