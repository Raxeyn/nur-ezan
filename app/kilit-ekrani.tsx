import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { GlassCard } from '@/components/GlassCard';
import { Icon } from '@/components/Icon';
import { LockPreview, type LockScene, SCENE_END } from '@/components/LockPreview';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
import { SettingRow } from '@/components/SettingRow';
import { Stepper } from '@/components/Stepper';
import { StickyCard } from '@/components/StickyCard';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/hooks/useTheme';
import { applyPaper, isWidgetModuleAvailable, paperPreview } from '@/modules/nur-widget';
import { openNotificationSettings } from '@/services/batteryService';
import { logWarn } from '@/services/http';
import { showIpucu } from '@/services/ipucu';
import { HAS_LOCK_SCREEN } from '@/services/magaza';
import { requestNotificationPermission } from '@/services/notificationService';
import { PAPER_BACKGROUNDS, PAPER_CONTENTS, PAPER_TOP, STICKY_STYLES, type PaperSettings } from '@/services/settings';
import { syncWidgetData } from '@/services/widgetService';

type Mode = 'kart' | 'resim';
const SCENES: { id: LockScene; label: string }[] = [
  { id: 'bos', label: 'Boşken' },
  { id: 'bildirim', label: 'Bildirim gelince' },
  { id: 'muzik', label: 'Müzik çalarken' },
];
const PLACES = [
  { label: 'Saatin altında', top: 32 },
  { label: 'Ortada', top: 44 },
  { label: 'Altta', top: 60 },
];

/** Kilit ekranı: arka plana dokunmayan bildirim kartı (ana yol), isteyene kendi resminin üstüne yazılan ve yeri seçilen kart. */
export default function KilitEkraniScreen() {
  const { settings, update } = useSettings();
  const { days, location } = usePrayer();
  const theme = useTheme();
  const paper = settings.paper;
  const [shot, setShot] = useState<string | null>(null);
  const [failed, setFailed] = useState(!isWidgetModuleAvailable);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<Mode>('kart');
  const [scene, setScene] = useState<LockScene>('bos');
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
      Alert.alert('Eklenemedi', 'Telefonun kilit ekranını değiştirmeye izin vermedi. “Arka planım kalsın” seçeneği bu telefonda da çalışır.');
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
    Alert.alert('Kilit ekranı resmin değişecek', `${paper.bg === 'foto' ? 'Seçtiğin resim, üstünde kartla kilit ekranına konur.' : 'Şimdiki kilit resminin yerine seçtiğin arka plan gelir. Kendi resmin kalsın istersen önce “Kilit resmimi seç”e dokun.'} Ana ekranın değişmez. Kaldırınca kilit ekranında ana ekranının resmi görünür.`, [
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

  const overlap = (paper.top ?? 0) < SCENE_END[scene];

  return (
    <SubScreen title="Kilit ekranı" subtitle="Telefon kilitliyken de sıradaki vakti gör.">
      <View className="mb-4 mt-5">
        <Segmented<Mode>
          options={[
            { id: 'kart', label: 'Arka planım kalsın' },
            { id: 'resim', label: 'Yerini ben seçeyim' },
          ]}
          value={mode}
          onChange={setMode}
        />
      </View>

      {/* Eskiden kartı arka plana yazdırmış olan, hangi sekmede olursa olsun geri alabilsin */}
      {mode === 'kart' && paper.enabled ? (
        <GlassCard className="mb-4" highlight>
          <Txt className="font-semibold">Kilit ekranında şu an Taha’nın resmi var</Txt>
          <Txt variant="muted" className="mb-3 mt-1">
            Kaldırınca ana ekranının resmi görünür. Eski kilit resmini telefonun duvar kâğıdı ayarından yeniden seçebilirsin.
          </Txt>
          <Button icon="reset" label={busy ? 'Bekle…' : 'Resmi kaldır'} disabled={busy} onPress={() => void turnOff()} />
        </GlassCard>
      ) : null}

      <LockPreview scene={scene} shot={mode === 'resim' ? shot : undefined} />
      {mode === 'resim' && !shot ? <Txt variant="small" className="mt-2 text-center">{failed ? 'Önizleme yok' : 'Hazırlanıyor…'}</Txt> : null}
      <View className="mt-3 flex-row flex-wrap justify-center" style={{ gap: 8 }}>
        {SCENES.map((x) => (
          <Chip key={x.id} label={x.label} active={scene === x.id} onPress={() => setScene(x.id)} />
        ))}
      </View>

      {mode === 'kart' ? (
        <>
          <GlassCard className="mt-4" dense>
            <SettingRow
              icon="lock-screen"
              title="Kilit ekranında göster"
              subtitle="Arka planına dokunmaz, saniye saniye sayar"
              value={settings.stickyBarEnabled}
              onValueChange={async (v) => {
                if (v) await requestNotificationPermission();
                update({ stickyBarEnabled: v });
              }}
            />
            <SettingRow icon="notifications-outline" title="Kilit ekranında görünmüyor mu?" subtitle="Açılan sayfada kilit ekranında göstermeyi aç" onPress={() => void openNotificationSettings()} />
          </GlassCard>
          <Txt variant="muted" className="mx-1 mt-3">
            Kart bildirimlerin yanında durur. Yeni mesaj ya da müzik gelince altına kayar; sırasını telefonun belirler.
          </Txt>
          {settings.stickyBarEnabled ? (
            <Section title="Kartın görünümü" hint="Kartı aşağı çekince böyle açılır.">
              <View className="mb-2 mt-1" style={{ gap: 14 }} accessibilityRole="radiogroup">
                {STICKY_STYLES.map((x) => (
                  <StickyCard key={x.id} style={x.id} label={x.label} hint={x.hint} active={settings.stickyBarStyle === x.id} showHijri={settings.stickyShowHijri} onPress={() => update({ stickyBarStyle: x.id })} />
                ))}
              </View>
            </Section>
          ) : null}
          {HAS_LOCK_SCREEN ? (
            <Section title="Ekranın üstünde" dense>
              <SettingRow icon="timer-outline" title="Yeri ayarlanan canlı sayaç" subtitle="Arka planın kalır; erişilebilirlik izni ister" onPress={() => router.push('/kilit-canli')} />
            </Section>
          ) : null}
        </>
      ) : (
        <>
          <Section title="Kartın yeri">
            <Stepper value={paper.top} {...PAPER_TOP} unit="%" onChange={(top) => set({ top })} />
            <View className="mt-3 flex-row flex-wrap" style={{ gap: 8 }}>
              {PLACES.map((x) => (
                <Chip key={x.top} label={x.label} active={paper.top === x.top} onPress={() => set({ top: x.top })} />
              ))}
            </View>
            {overlap ? (
              <View className="mt-4 flex-row items-center">
                <Icon name="warning" size={18} color={theme.accent} />
                <Txt variant="muted" className="ml-2 flex-1">
                  {scene === 'muzik' ? 'Müzik çalar' : 'Bildirimler'} kartın üstünü örter. “Altta” yerini seç.
                </Txt>
              </View>
            ) : null}
          </Section>
          <Section title="Arka plan" hint="Telefon, kilit resmini uygulamalara vermiyor. Aynı resmi galeriden seçersen arka planın aynı kalır, kart üstüne yazılır.">
            <Button className="mb-3" variant={paper.bg === 'foto' ? 'ghost' : undefined} icon="image-outline" label={paper.bg === 'foto' ? 'Başka resim seç' : 'Kilit resmimi seç'} onPress={() => void pickPhoto()} />
            <View className="flex-row flex-wrap" style={{ gap: 8 }}>
              {PAPER_BACKGROUNDS.map((x) => (
                <Chip key={x.id} label={x.label} active={paper.bg === x.id} onPress={() => (x.id === 'foto' && !paper.photo ? void pickPhoto() : set({ bg: x.id }))} />
              ))}
            </View>
          </Section>
          <Section title="Kartta ne yazsın?">
            <View className="flex-row flex-wrap" style={{ gap: 8 }}>
              {PAPER_CONTENTS.map((x) => (
                <Chip key={x.id} label={x.label} active={paper.content === x.id} onPress={() => set({ content: x.id })} />
              ))}
            </View>
          </Section>
          <Button
            className="mt-5"
            icon={paper.enabled ? 'close' : 'lock-screen'}
            variant={paper.enabled ? 'ghost' : undefined}
            label={busy ? 'Bekle…' : paper.enabled ? 'Kilit ekranından kaldır' : 'Kilit ekranına ekle'}
            disabled={busy}
            onPress={() => (paper.enabled ? void turnOff() : askOn())}
          />
        </>
      )}
    </SubScreen>
  );
}
