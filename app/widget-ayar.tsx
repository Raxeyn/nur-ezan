import { useState } from 'react';
import { Linking, Platform, Pressable, TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
import { SettingRow } from '@/components/SettingRow';
import { Stepper } from '@/components/Stepper';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { WidgetPreview } from '@/components/WidgetPreview';
import { FONT_SCALES, type FontScaleId } from '@/constants/theme';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/hooks/useTheme';
import { DEFAULT_WIDGET, type WidgetDesign, type WidgetLayout, type WidgetSettings, type WidgetShow } from '@/services/settings';
import { syncWidgetData } from '@/services/widgetService';
import { WIDGET_BG_PRESETS } from '@/services/widgetStyle';
import { isWidgetModuleAvailable } from '@/modules/nur-widget';

const HEX = /^#[0-9a-fA-F]{6}$/;

export default function WidgetAyarScreen() {
  const { settings, update } = useSettings();
  const { days, location } = usePrayer();
  const theme = useTheme();
  const w = settings.widget;
  const set = (patch: Partial<WidgetSettings>) => update({ widget: { ...w, ...patch } });
  const [hex, setHex] = useState(w.bgColor);
  const [pushed, setPushed] = useState<null | 'ok' | 'none'>(null);

  const isPreset = WIDGET_BG_PRESETS.some((p) => p.color.toLowerCase() === w.bgColor.toLowerCase());

  const onHex = (t: string) => {
    const v = ('#' + t.replace(/[^0-9a-fA-F]/g, '')).slice(0, 7).toUpperCase();
    setHex(v);
    if (HEX.test(v)) set({ bgColor: v });
  };

  const pushNow = async () => {
    await syncWidgetData(days, settings, location.label, true);
    setPushed(isWidgetModuleAvailable ? 'ok' : 'none');
  };

  return (
    <SubScreen title="Widget Düzenle" subtitle="Ana ekran ve kilit ekranı widget'larının görünümü. Değişiklikler anında kaydedilir ve uygulanır.">
      <View className="mt-5">
        <WidgetPreview settings={settings} />
        <Txt variant="small" className="mt-2 text-center">
          Canlı önizleme · arka plan simgesel bir duvar kâğıdıdır
        </Txt>
      </View>

      <Section title="Tasarım" hint={w.design === 'camii' ? 'Camili görünüm, widget\'ı büyütüp küçülttükçe kendini alana göre düzenler.' : undefined}>
        <Segmented<WidgetDesign>
          options={[
            { id: 'camii', label: 'Camili' },
            { id: 'sade', label: 'Sade' },
          ]}
          value={w.design}
          onChange={(v) => set({ design: v })}
        />
      </Section>

      <Section title="Arka Plan">
        <Txt variant="small" className="mb-2">
          Renk
        </Txt>
        <View className="flex-row flex-wrap gap-2">
          {WIDGET_BG_PRESETS.map((p) => (
            <Chip
              key={p.id}
              label={p.label}
              color={p.color}
              active={w.bgColor.toLowerCase() === p.color.toLowerCase()}
              onPress={() => {
                setHex(p.color);
                set({ bgColor: p.color });
              }}
            />
          ))}
        </View>
        <Txt variant="small" className="mb-1 mt-4">
          Özel renk (#RRGGBB){!isPreset ? ' · seçili' : ''}
        </Txt>
        <TextInput
          value={hex}
          onChangeText={onHex}
          onEndEditing={() => setHex(w.bgColor)}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={7}
          placeholder={DEFAULT_WIDGET.bgColor}
          placeholderTextColor={theme.textMuted}
          className="rounded-2xl px-4 py-3 text-base"
          style={{ color: theme.text, backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder }}
        />
        <Txt variant="small" className="mb-2 mt-4">
          Saydamlık: %{w.bgOpacity} opak
        </Txt>
        <Stepper value={w.bgOpacity} min={0} max={100} step={5} unit="%" onChange={(v) => set({ bgOpacity: v })} />
        <View className="mt-2 flex-row flex-wrap gap-2">
          {[0, 25, 50, 75, 100].map((v) => (
            <Chip key={v} label={v === 0 ? 'Tam saydam' : v === 100 ? 'Opak' : `%${v}`} active={w.bgOpacity === v} onPress={() => set({ bgOpacity: v })} />
          ))}
        </View>
      </Section>

      <Section title="Yazı ve Sayaç">
        <Txt variant="small" className="mb-2">
          Yazı boyutu
        </Txt>
        <Segmented<FontScaleId> options={FONT_SCALES.map((f) => ({ id: f.id, label: f.label }))} value={w.textScale} onChange={(v) => set({ textScale: v })} />
        <SettingRow icon="timer-outline" title="Kalan süre sayacı" subtitle="Sıradaki vakte canlı geri sayım (pil dostu)" value={w.showCountdown} onValueChange={(v) => set({ showCountdown: v })} />
      </Section>

      {w.design === 'sade' ? (
        <Section title="Görünüm" hint={w.show === 'all' && w.layout === 'compact' ? "Tüm vakitler kompakt görünümde dikey listelenir; daha rahat okumak için widget'ı uzatın veya Geniş görünümü seçin." : undefined}>
          <Txt variant="small" className="mb-2">
            Boyut
          </Txt>
          <Segmented<WidgetLayout>
            options={[
              { id: 'compact', label: 'Kompakt' },
              { id: 'wide', label: 'Geniş' },
            ]}
            value={w.layout}
            onChange={(v) => set({ layout: v })}
          />
          <Txt variant="small" className="mb-2 mt-4">
            Gösterilecek vakitler
          </Txt>
          <Segmented<WidgetShow>
            options={[
              { id: 'next', label: 'Sadece sıradaki' },
              { id: 'all', label: 'Tümü' },
            ]}
            value={w.show}
            onChange={(v) => set({ show: v })}
          />
        </Section>
      ) : null}

      {Platform.OS === 'android' ? (
        <Section title="Kilit ekranına ekle">
          <Txt className="font-semibold">Samsung: LockStar</Txt>
          <Txt variant="muted" className="mt-1">
            Good Lock → LockStar → kilit ekranını düzenle → boş yere dokun → Widget ekle → NÛR → Kilit Ekranı Vakti.
          </Txt>
          <Txt variant="small" className="mt-2">
            Düzenleyicide görünüp kilit ekranında kayboluyorsa bu, Samsung’un bildiği bir LockStar hatasıdır. Düzenleyip yeniden kaydetmek geçici olarak geri getirir.
          </Txt>
          <Txt className="mt-5 font-semibold">Diğer yol: Widgets Anywhere</Txt>
          <Txt variant="muted" className="mt-1">
            NÛR widget’ını kilit ekranının üstünde gösteren ayrı, açık kaynak bir uygulama. Erişilebilirlik izni ister; bu geniş bir izindir, yalnızca kendi GitHub sayfasından indir.
          </Txt>
          <Button className="mt-3" variant="ghost" icon="download-outline" label="GitHub sayfasını aç" onPress={() => void Linking.openURL('https://github.com/zacharee/LockscreenWidgets/releases').catch(() => {})} />
        </Section>
      ) : null}

      <Section title="Uygula">
        <Button variant="ghost" icon="refresh" label="Widget'ı şimdi güncelle" onPress={() => void pushNow()} />
        {pushed === 'none' ? (
          <Txt variant="small" className="mt-2">
            {Platform.OS === 'android' ? 'Bu derlemede widget güncelleme modülü yok; widget bir sonraki vakit geçişinde yenilenir.' : 'Ana ekran widget\'ları şu an yalnızca Android\'de desteklenir.'}
          </Txt>
        ) : pushed === 'ok' ? (
          <Txt variant="small" className="mt-2">
            Ana ekrandaki widget'lar güncellendi.
          </Txt>
        ) : null}
        <Pressable
          onPress={() => {
            setHex(DEFAULT_WIDGET.bgColor);
            update({ widget: { ...DEFAULT_WIDGET } });
          }}
          className="mt-3 items-center py-2"
          accessibilityRole="button"
        >
          <Txt variant="accent">Varsayılan görünüme dön</Txt>
        </Pressable>
        <Txt variant="small" className="mt-1">
          {Platform.OS === 'android' ? "Widget eklemek için ana ekranda boş bir yere uzun basın → Widget'lar → NÛR." : ''}
        </Txt>
      </Section>
    </SubScreen>
  );
}
