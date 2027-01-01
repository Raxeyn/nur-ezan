import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, Image, Platform, View } from 'react-native';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
import { SettingRow } from '@/components/SettingRow';
import { StickyCard } from '@/components/StickyCard';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/hooks/useTheme';
import { applyPaper, isWidgetModuleAvailable, paperPreview } from '@/modules/nur-widget';
import { logWarn } from '@/services/http';
import { showIpucu } from '@/services/ipucu';
import { HAS_LOCK_SCREEN } from '@/services/magaza';
import { requestNotificationPermission } from '@/services/notificationService';
import { PAPER_BACKGROUNDS, PAPER_CONTENTS, STICKY_STYLES, type PaperSettings } from '@/services/settings';
import { syncWidgetData } from '@/services/widgetService';

const PREVIEW_H = 430;

/** Kilit ekranı: duvar kâğıdına çizilen kart, bildirimdeki canlı sayaç ve (GitHub sürümünde) ekranın üstüne çizilen katman. */
export default function KilitEkraniScreen() {
  const { settings, update } = useSettings();
  const { days, location } = usePrayer();
  const theme = useTheme();
  const paper = settings.paper;
  const [shot, setShot] = useState<string | null>(null);
  const [failed, setFailed] = useState(!isWidgetModuleAvailable);
  const [busy, setBusy] = useState(false);
  const screen = Dimensions.get('screen');
  const width = (PREVIEW_H * Math.min(screen.width, screen.height)) / Math.max(screen.width, screen.height);
  const set = (patch: Partial<PaperSettings>) => update({ paper: { ...paper, ...patch } });

  // Gerçek çizim: önce veri yazılır, sonra yerel kod aynı veriden çizer
  useEffect(() => {
    if (!isWidgetModuleAvailable) return;
    let alive = true;
    const t = setTimeout(async () => {
      await syncWidgetData(days, settings, location.label);
      const uri = await paperPreview(settings.paper);
      if (!alive) return;
      setFailed(!uri);
      if (uri) setShot(uri);
    }, 200);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [days, settings, location.label]);

  const turnOn = async () => {
    setBusy(true);
    const next = { ...paper, enabled: true };
    await syncWidgetData(days, { ...settings, paper: next }, location.label);
    const ok = await applyPaper();
    setBusy(false);
    if (ok) {
      update({ paper: next });
      showIpucu('Kilit ekranına eklendi', 'Telefonu kilitleyip bakabilirsin. Her vakitte kendiliğinden yenilenir.', 5000);
    } else {
      await syncWidgetData(days, settings, location.label);
      Alert.alert('Eklenemedi', 'Telefonun kilit ekranını değiştirmeye izin vermedi. Aşağıdaki canlı sayaç bu telefonda da çalışır.');
    }
  };
  const turnOff = async () => {
    setBusy(true);
    const next = { ...paper, enabled: false };
    update({ paper: next });
    await syncWidgetData(days, { ...settings, paper: next }, location.label);
    await applyPaper();
    setBusy(false);
  };
  const askOn = () =>
    Alert.alert('Kilit ekranı resmin değişecek', 'Kart, kilit ekranının duvar kâğıdına çizilir. Ana ekranın resmi değişmez. Kapatınca kilit ekranında ana ekranının resmi görünür; şimdiki kilit ekranı resmini sonra yeniden seçmen gerekir.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Ekle', onPress: () => void turnOn() },
    ]);

  const pickPhoto = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true, multiple: false });
    const asset = res.canceled ? undefined : res.assets?.[0];
    if (!asset) return;
    try {
      const dir = new Directory(Paths.document, 'kilit');
      if (dir.exists) dir.delete();
      dir.create({ intermediates: true });
      const dest = new File(dir, `foto-${Date.now()}`);
      new File(asset.uri).copy(dest);
      set({ bg: 'foto', photo: dest.uri });
    } catch (e) {
      logWarn('kilit', e);
      Alert.alert('Fotoğraf açılamadı', 'Başka bir fotoğraf dene.');
    }
  };

  if (Platform.OS === 'ios') {
    return (
      <SubScreen title="Kilit ekranı">
        <Txt variant="muted" className="mt-4">
          Bu özellik Android telefonlarda çalışır.
        </Txt>
      </SubScreen>
    );
  }

  return (
    <SubScreen title="Kilit ekranı" subtitle="Beğendiğin kartı seç, telefonun kilitliyken de gör.">
      <View style={{ marginTop: 20, alignSelf: 'center', width, height: PREVIEW_H, borderRadius: 30, overflow: 'hidden', borderWidth: 3, borderColor: theme.glassBorder, backgroundColor: theme.fill, alignItems: 'center', justifyContent: 'center' }}>
        {shot ? <Image source={{ uri: shot }} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel="Kilit ekranı önizlemesi" /> : failed ? <Txt variant="small">Önizleme yok</Txt> : <ActivityIndicator color={theme.accent} />}
        {shot ? (
          <View style={{ position: 'absolute', top: '11%', alignItems: 'center' }} accessible={false}>
            <Txt style={{ color: '#FFFFFF', fontSize: 40, lineHeight: 48, fontWeight: '300' }} maxFontSizeMultiplier={1}>
              09:41
            </Txt>
          </View>
        ) : null}
      </View>

      <Button
        className="mt-4"
        icon={paper.enabled ? 'close' : 'lock-screen'}
        variant={paper.enabled ? 'ghost' : undefined}
        label={busy ? 'Bekle…' : paper.enabled ? 'Kilit ekranından kaldır' : 'Kilit ekranına ekle'}
        disabled={busy}
        onPress={() => (paper.enabled ? void turnOff() : askOn())}
      />

      <Section title="Kartta ne yazsın?">
        <View className="flex-row flex-wrap" style={{ gap: 8 }}>
          {PAPER_CONTENTS.map((x) => (
            <Chip key={x.id} label={x.label} active={paper.content === x.id} onPress={() => set({ content: x.id })} />
          ))}
        </View>
      </Section>
      <Section title="Arka plan">
        <View className="flex-row flex-wrap" style={{ gap: 8 }}>
          {PAPER_BACKGROUNDS.map((x) => (
            <Chip key={x.id} label={x.label} active={paper.bg === x.id} onPress={() => (x.id === 'foto' && (!paper.photo || paper.bg === 'foto') ? void pickPhoto() : set({ bg: x.id }))} />
          ))}
        </View>
      </Section>
      <Section title="Kartın yeri" hint="Müzik ya da bildirimler kartın üstüne gelirse öbür yeri seç.">
        <Segmented<PaperSettings['place']>
          options={[
            { id: 'orta', label: 'Ortada' },
            { id: 'alt', label: 'Altta' },
          ]}
          value={paper.place}
          onChange={(place) => set({ place })}
        />
      </Section>

      <Section title="Canlı sayaç" hint="Görünmüyorsa telefonun kilit ekranı ayarından “bütün bildirim içeriğini göster”i seç.">
        <SettingRow
          icon="timer-outline"
          title="Geri sayımlı kart"
          subtitle="Bildirimlerin arasında saniye saniye sayar, resmin değişmez"
          value={settings.stickyBarEnabled}
          onValueChange={async (v) => {
            if (v) await requestNotificationPermission();
            update({ stickyBarEnabled: v });
          }}
        />
        {settings.stickyBarEnabled ? (
          <View className="mb-2 mt-2" style={{ gap: 14 }} accessibilityRole="radiogroup">
            {STICKY_STYLES.map((x) => (
              <StickyCard key={x.id} style={x.id} label={x.label} hint={x.hint} active={settings.stickyBarStyle === x.id} showHijri={settings.stickyShowHijri} onPress={() => update({ stickyBarStyle: x.id })} />
            ))}
          </View>
        ) : null}
      </Section>

      {HAS_LOCK_SCREEN ? (
        <Section title="Resmini değiştirmeden" dense>
          <SettingRow icon="lock-screen" title="Ekranın üstünde canlı sayaç" subtitle="Ayet ve geri sayım; erişilebilirlik izni ister" onPress={() => router.push('/kilit-canli')} />
        </Section>
      ) : null}
    </SubScreen>
  );
}
