import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { PlayButton } from '@/components/PlayButton';
import { Section } from '@/components/Section';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { ADHAN_SOUNDS, ALERT_SOUNDS, type AlertSoundId, type UnifiedSoundId } from '@/constants/sounds';
import { useSettings } from '@/context/SettingsContext';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { stopSound, toggleUnifiedSound } from '@/services/audioService';
import { logWarn } from '@/services/http';

function SoundRow({ id, title, note, first }: { id: UnifiedSoundId; title: string; note?: string; first?: boolean }) {
  const { settings, update } = useSettings();
  const theme = useTheme();
  const h = useHaptics();
  const active = settings.adhanSound === id;
  return (
    <View className="flex-row items-center py-1" style={{ borderTopWidth: first ? 0 : 1, borderTopColor: theme.line }}>
      <Pressable
        onPress={() => {
          h.select();
          update({ adhanSound: id, preAlertSound: ALERT_SOUNDS.some((a) => a.id === id) ? (id as AlertSoundId) : 'sistem' });
        }}
        className="min-h-[56px] flex-1 flex-row items-center py-2 active:opacity-70"
        accessibilityRole="radio"
        accessibilityState={{ checked: active }}
        accessibilityLabel={title}
      >
        <Icon name={active ? 'radio-button-on' : 'radio-button-off'} size={22} color={active ? theme.accent : theme.textMuted} />
        <View className="ml-3 flex-1 pr-3">
          <Txt className="font-medium">{title}</Txt>
          {note ? <Txt variant="small">{note}</Txt> : null}
        </View>
      </Pressable>
      {id !== 'sistem' ? <PlayButton audioKey={`ses:${id}`} label={title} onPress={() => void toggleUnifiedSound(settings, id)} /> : null}
    </View>
  );
}

export default function SesAyarScreen() {
  const { settings, update } = useSettings();
  // Bu sayfadan çıkınca yalnızca önizleme sesi durur; çalan radyo ya da tilavet sürer
  useEffect(() => () => stopSound('ses:'), []);

  const pickCustom = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true, multiple: false });
    const asset = res.canceled ? undefined : res.assets?.[0];
    if (!asset) return;
    let uri = asset.uri;
    try {
      const dir = new Directory(Paths.document, 'sounds');
      if (!dir.exists) dir.create({ intermediates: true });
      const dest = new File(dir, asset.name.replace(/[^\w.\-]/g, '_'));
      if (dest.exists) dest.delete();
      new File(asset.uri).copy(dest);
      uri = dest.uri;
    } catch (e) {
      logWarn('ses', e); // kopyalanamazsa önbellekteki dosyayla devam
    }
    update({ customSound: { uri, name: asset.name }, adhanSound: 'custom' });
  };

  return (
    <SubScreen title="Ezan ve bildirim sesi" subtitle="Seçtiğin ses vakit girince ve ön uyarıda çalar. Tek bir vakte farklı ses vermek için Bildirimler sayfasını kullan.">
      <Section title="Ezanlar" dense>
        {ADHAN_SOUNDS.map((s, i) => (
          <SoundRow key={s.id} id={s.id} title={s.label} note={s.description.replace(/ \(gerçek müezzin kaydı\)/, '')} first={i === 0} />
        ))}
      </Section>
      <Section title="Kısa uyarılar" dense>
        {ALERT_SOUNDS.map((s, i) => (
          <SoundRow key={s.id} id={s.id} title={s.label} first={i === 0} />
        ))}
      </Section>
      <Section title="Diğer">
        <SoundRow id="sistem" title="Telefonun bildirim sesi" first />
        {settings.customSound ? <SoundRow id="custom" title={settings.customSound.name} note="Kendi dosyan · uygulama açıkken çalar, kapalıyken telefonun bildirim sesi duyulur" /> : null}
        <Button className="mt-3" variant="ghost" icon="add" label={settings.customSound ? 'Başka dosya seç' : 'Kendi MP3 dosyanı ekle'} onPress={() => void pickCustom()} />
      </Section>
    </SubScreen>
  );
}
