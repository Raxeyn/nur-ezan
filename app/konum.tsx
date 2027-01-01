import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Section } from '@/components/Section';
import { Stepper } from '@/components/Stepper';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { PRAYER_LABELS, PRAYER_ORDER } from '@/constants/prayers';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { searchIller } from '@/data/iller';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { NO_OFFSETS, OFFSET_LIMIT } from '@/services/settings';

/** Vakitlerin hesaplandığı yer ve vakitlere eklenen dakikalar. */
export default function KonumScreen() {
  const { settings, update } = useSettings();
  const { location, today, loading, offline, locationUnknown, refresh } = usePrayer();
  const theme = useTheme();
  const h = useHaptics();
  const [query, setQuery] = useState('');
  const manual = settings.manualLocation;
  const found = query.trim() ? searchIller(query).slice(0, 8) : [];
  const shifted = PRAYER_ORDER.some((k) => settings.timeOffsets[k] !== 0);

  return (
    <SubScreen back="Geri" title="Konum ve vakitler" subtitle="Ezan, buradaki yere ve dakikalara göre okunur.">
      <Section title="Yerin">
        <View className="flex-row items-center">
          <Icon name="location-outline" size={24} color={theme.accent} />
          <View className="ml-3 flex-1">
            <Txt className="text-base font-semibold">{location.label}</Txt>
            <Txt variant="small" className="mt-0.5">
              {loading ? 'Vakitler yenileniyor…' : locationUnknown ? 'Konumun bulunamadı. Konumu aç ya da ilini seç.' : manual ? 'Elle seçildi. Yolculukta değişmez.' : 'Telefonun konumu. Başka yere gidince kendiliğinden değişir.'}
            </Txt>
          </View>
        </View>
        {offline && !loading ? (
          <Txt variant="small" className="mt-3">
            İnternet yok; yeni yerin vakitleri bağlanınca gelecek.
          </Txt>
        ) : null}
        <Button
          className="mt-4"
          icon="locate-outline"
          label={manual ? 'Telefonun konumunu kullan' : 'Konumumu bul'}
          disabled={loading}
          onPress={() => (manual ? update({ manualLocation: undefined }) : void refresh({ force: true, relocate: true }))}
        />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Ya da ilini yaz"
          placeholderTextColor={theme.textMuted}
          className="mt-3 rounded-2xl px-4 py-3 text-base"
          style={{ color: theme.text, backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder }}
          returnKeyType="search"
          accessibilityLabel="İl ara"
        />
        {found.map((x) => (
          <Pressable
            key={x.label}
            className="min-h-[48px] flex-row items-center px-1 active:opacity-70"
            style={{ borderBottomWidth: 1, borderBottomColor: theme.line }}
            accessibilityRole="button"
            onPress={() => {
              h.select();
              setQuery('');
              update({ manualLocation: x });
            }}
          >
            <Txt className="flex-1 font-medium">{x.label}</Txt>
            {manual?.label === x.label ? <Icon name="checkmark" size={18} color={theme.accent} /> : null}
          </Pressable>
        ))}
        {query.trim() && found.length === 0 ? (
          <Txt variant="small" className="mt-3">
            Bu adda bir il yok.
          </Txt>
        ) : null}
      </Section>

      <Section title="Dakika ayarı" hint="Vakitler Diyanet yöntemiyle hesaplanır. Yakınındaki camiden erken ya da geç okunuyorsa farkı buradan kapat. Oruçta imsakı ileri, akşamı geri alma.">
        {PRAYER_ORDER.map((k, i) => (
          <View key={k} className="flex-row items-center py-2.5" style={{ borderTopWidth: i ? 1 : 0, borderTopColor: theme.line }}>
            <View className="flex-1">
              <Txt className="font-medium">{PRAYER_LABELS[k]}</Txt>
              <Txt variant="small" style={{ fontVariant: ['tabular-nums'] }}>
                {today?.times[k] ?? '--:--'}
              </Txt>
            </View>
            <View style={{ width: 176 }}>
              <Stepper value={settings.timeOffsets[k]} min={-OFFSET_LIMIT} max={OFFSET_LIMIT} step={1} unit=" dk" onChange={(v) => update({ timeOffsets: { ...settings.timeOffsets, [k]: v } })} />
            </View>
          </View>
        ))}
        {shifted ? <Button className="mt-3" variant="ghost" icon="reset" label="Farkları sıfırla" onPress={() => update({ timeOffsets: { ...NO_OFFSETS } })} /> : null}
      </Section>
    </SubScreen>
  );
}
