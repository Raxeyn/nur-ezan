import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Updates from 'expo-updates';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Platform, Pressable, TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { Screen } from '@/components/Screen';
import { SettingRow } from '@/components/SettingRow';
import { Txt } from '@/components/Txt';
import { UpdateModal } from '@/components/UpdateModal';
import { PRAYER_LABELS } from '@/constants/prayers';
import { ADHAN_SOUNDS, type AdhanSoundId } from '@/constants/sounds';
import { THEME_OPTIONS, type AppThemeId } from '@/constants/theme';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/hooks/useTheme';
import { playAdhan, stopSound } from '@/services/audioService';
import { getBrandTip, openAutoStart, openBatteryOptimization, openExactAlarmSettings } from '@/services/batteryService';
import { isExactAlarmGranted, requestNotificationPermission, sendTestNotification } from '@/services/notificationService';
import type { Settings } from '@/services/settings';
import { applyOtaUpdate, checkForApkUpdate, checkForOtaUpdate, currentVersion, getGithubRepo, type ApkRelease } from '@/services/updateService';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="mt-6">
      <Txt variant="accent" className="mb-2 ml-1">
        {title.toLocaleUpperCase('tr-TR')}
      </Txt>
      <GlassCard>{children}</GlassCard>
    </View>
  );
}

export default function AyarlarScreen() {
  const { settings, update } = useSettings();
  const { location, refresh, loading } = usePrayer();
  const theme = useTheme();
  const [name, setName] = useState(settings.appName);
  const [playing, setPlaying] = useState<AdhanSoundId | null>(null);
  const [missingSound, setMissingSound] = useState<AdhanSoundId | null>(null);
  const [checking, setChecking] = useState(false);
  const [release, setRelease] = useState<ApkRelease | null>(null);
  const [exactAlarm, setExactAlarm] = useState<boolean | null>(null);
  const { isUpdatePending } = Updates.useUpdates();
  const tip = getBrandTip();

  // Uygulama adı: yazarken, odak kaybında ve ekrandan ayrılırken kalıcı kaydedilir
  const nameRef = useRef(name);
  nameRef.current = name;
  const savedNameRef = useRef(settings.appName);
  savedNameRef.current = settings.appName;
  const commitName = useCallback(() => {
    const v = nameRef.current.trim() || 'NÛR';
    if (v !== savedNameRef.current) update({ appName: v });
  }, [update]);
  useEffect(() => () => commitName(), [commitName]);

  useEffect(() => setName(settings.appName), [settings.appName]);
  useEffect(() => () => stopSound(), []);

  // Tam zamanlı alarm izni durumu (ayarlardan dönünce yeniden okunur)
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const read = () => void isExactAlarmGranted().then(setExactAlarm);
    read();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && read());
    return () => sub.remove();
  }, []);

  const preview = async (id: AdhanSoundId) => {
    if (playing === id) {
      stopSound();
      setPlaying(null);
      return;
    }
    setMissingSound(null);
    const res = await playAdhan(settings, id);
    if (!res.ok) {
      setPlaying(null);
      setMissingSound(id);
      return;
    }
    setPlaying(id);
  };

  const pickCustomSound = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true, multiple: false });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    try {
      const dir = new Directory(Paths.document, 'sounds');
      if (!dir.exists) dir.create({ intermediates: true });
      const safeName = asset.name.replace(/[^\w.\-]/g, '_');
      const dest = new File(dir, safeName);
      if (dest.exists) dest.delete();
      new File(asset.uri).copy(dest);
      update({ customSound: { uri: dest.uri, name: asset.name }, adhanSound: 'custom' });
    } catch {
      // kopyalanamazsa önbellekteki dosyayla devam
      update({ customSound: { uri: asset.uri, name: asset.name }, adhanSound: 'custom' });
    }
  };

  const checkUpdates = async () => {
    setChecking(true);
    try {
      if (await checkForOtaUpdate()) {
        Alert.alert('Güncelleme hazır', 'Arayüz güncellemesi indirildi.', [
          { text: 'Sonra', style: 'cancel' },
          { text: 'Yeniden başlat', onPress: () => void applyOtaUpdate() },
        ]);
        return;
      }
      const r = await checkForApkUpdate({ force: true });
      if (r) setRelease(r);
      else Alert.alert('Güncelsiniz', `NÛR ${currentVersion()} en son sürüm.`);
    } catch {
      Alert.alert('Kontrol edilemedi', 'İnternet bağlantınızı kontrol edin.');
    } finally {
      setChecking(false);
    }
  };

  const toggles = settings.prayerToggles;
  const setToggle = (k: keyof Settings['prayerToggles'], v: boolean) => update({ prayerToggles: { ...toggles, [k]: v } });

  return (
    <Screen>
      <Txt variant="title">Ayarlar</Txt>
      <Txt variant="muted" className="mt-1">
        NÛR tamamen ücretsizdir. Reklam yok, abonelik yok. 🤍
      </Txt>

      <Section title="Görünüm">
        <Txt variant="small" className="mb-1">
          Uygulama başlığı
        </Txt>
        <TextInput
          value={name}
          onChangeText={setName}
          onEndEditing={commitName}
          onSubmitEditing={commitName}
          maxLength={24}
          placeholder="NÛR"
          placeholderTextColor={theme.textMuted}
          className="rounded-2xl px-4 py-3 text-base"
          style={{ color: theme.text, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: theme.glassBorder }}
          returnKeyType="done"
        />
        <SettingRow icon="leaf-outline" title="Hafif Mod" subtitle="Animasyonları ve bulanıklığı kapatır; düşük donanımlı telefonlarda akıcılık ve pil tasarrufu sağlar." value={settings.liteMode} onValueChange={(v) => update({ liteMode: v })} />
        <SettingRow icon="phone-portrait-outline" title="Titreşim" subtitle="Rehber, zikirmatik ve butonlarda dokunsal geri bildirim" value={settings.haptics} onValueChange={(v) => update({ haptics: v })} />
        <Txt variant="small" className="mb-2 mt-3">
          Uygulama Teması
        </Txt>
        <View className="flex-row flex-wrap gap-2 pb-1">
          {THEME_OPTIONS.map((t) => {
            const active = (settings.appTheme ?? 'vakit') === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => update({ appTheme: t.id as AppThemeId })}
                className="flex-row items-center rounded-full px-3 py-1.5"
                style={{
                  backgroundColor: active ? theme.accent : 'rgba(255,255,255,0.07)',
                  borderWidth: 1,
                  borderColor: active ? theme.accent : theme.glassBorder,
                }}
              >
                <View className="mr-1.5 h-3 w-3 rounded-full" style={{ backgroundColor: t.color, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' }} />
                <Txt className="text-xs font-semibold" style={{ color: active ? '#1A1206' : theme.text }}>
                  {t.label}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </Section>

      <Section title="Ezan ve Bildirimler">
        <SettingRow
          icon="notifications-outline"
          title="Vakitte otomatik ezan"
          subtitle="Vakit girdiğinde seçili ezan sesi okunur"
          value={settings.adhanEnabled}
          onValueChange={async (v) => {
            if (v) await requestNotificationPermission();
            update({ adhanEnabled: v });
          }}
        />
        {settings.adhanEnabled ? (
          <>
            <View className="flex-row flex-wrap gap-2 pb-2">
              {(Object.keys(toggles) as (keyof Settings['prayerToggles'])[]).map((k) => (
                <Pressable key={k} onPress={() => setToggle(k, !toggles[k])} className="rounded-full px-3 py-1.5" style={{ backgroundColor: toggles[k] ? theme.accent : 'rgba(255,255,255,0.07)' }}>
                  <Txt className="text-xs font-semibold" style={{ color: toggles[k] ? '#1A1206' : theme.textMuted }}>
                    {PRAYER_LABELS[k]}
                  </Txt>
                </Pressable>
              ))}
            </View>
            <SettingRow icon="alarm-outline" title="Ezana 5 Dk Kala" subtitle="Vakitten 5 dakika önce kısa bir uyarı" value={settings.preAlert5} onValueChange={(v) => update({ preAlert5: v })} />
            <SettingRow
              icon="pin-outline"
              title="Bildirim Çubuğu Vakit Kartı"
              subtitle="İzin verildiğinde günün tüm vakitlerini bildirim çubuğunda sabit gösterir"
              value={settings.stickyBarEnabled ?? true}
              onValueChange={async (v) => {
                if (v) await requestNotificationPermission();
                update({ stickyBarEnabled: v });
              }}
            />
            <SettingRow icon="heart-outline" title="Bildirimlerde ayet ve hadis göster" subtitle="Vakit bildirimlerinde kalbe dokunan kısa ayet veya hadis" value={settings.showHadithInNotifications ?? true} onValueChange={(v) => update({ showHadithInNotifications: v })} />
            <SettingRow icon="paper-plane-outline" title="Test bildirimi gönder" subtitle="5 saniye içinde örnek ezan bildirimi" onPress={() => void sendTestNotification(settings)} />
          </>
        ) : null}
      </Section>

      <Section title="Ezan Sesi">
        {ADHAN_SOUNDS.map((s) => (
          <SettingRow
            key={s.id}
            icon={settings.adhanSound === s.id ? 'radio-button-on' : 'radio-button-off'}
            title={s.label}
            subtitle={missingSound === s.id ? 'Ses dosyası bekleniyor' : s.description}
            onPress={() => update({ adhanSound: s.id })}
            right={
              <Pressable onPress={() => void preview(s.id)} hitSlop={10}>
                <Ionicons name={playing === s.id ? 'stop-circle' : 'play-circle'} size={30} color={s.source ? theme.accent : theme.textMuted} />
              </Pressable>
            }
          />
        ))}
        {settings.customSound ? (
          <SettingRow
            icon={settings.adhanSound === 'custom' ? 'radio-button-on' : 'radio-button-off'}
            title={settings.customSound.name}
            subtitle="Özel MP3 · uygulama açıkken birebir çalar; arka planda bildirim sesi kullanılır"
            onPress={() => update({ adhanSound: 'custom' })}
            right={
              <Pressable onPress={() => void preview('custom')} hitSlop={10}>
                <Ionicons name={playing === 'custom' ? 'stop-circle' : 'play-circle'} size={30} color={theme.accent} />
              </Pressable>
            }
          />
        ) : null}
        <Button className="mt-2" variant="ghost" icon="add" label="Özel MP3 Ezan Ekle" onPress={() => void pickCustomSound()} />
      </Section>

      <Section title="Konum">
        <SettingRow icon="location-outline" title={location.label} subtitle="Vakitler Diyanet metoduyla (AlAdhan, method=13) hesaplanır ve 30 gün çevrimdışı saklanır." />
        <Button variant="ghost" icon="locate-outline" label={loading ? 'Yenileniyor…' : 'Konumu ve vakitleri yenile'} onPress={() => void refresh({ force: true, relocate: true })} disabled={loading} />
      </Section>

      {Platform.OS === 'android' ? (
        <Section title="Pil ve Arka Plan">
          <Txt variant="small">
            Ezanın vaktinde okunması için {tip.brand} cihazınızda pil kısıtlamasını kapatın: {tip.steps}
          </Txt>
          <SettingRow icon="battery-charging-outline" title="Pil optimizasyonunu kapat" onPress={() => void openBatteryOptimization()} />
          <SettingRow icon="rocket-outline" title="Otomatik başlatmaya izin ver" subtitle="Xiaomi, Huawei, Oppo, Vivo vb." onPress={() => void openAutoStart()} />
          <SettingRow
            icon="alarm-outline"
            title="Tam zamanlı alarm izni"
            subtitle={exactAlarm === false ? 'Kapalı: ezan birkaç dakika gecikebilir. Açmak için dokunun.' : exactAlarm ? 'Açık: ezan tam vaktinde okunur.' : 'Android 12+ için ezanın dakikasında okunması'}
            onPress={() => void openExactAlarmSettings()}
          />
        </Section>
      ) : null}

      <Section title="Güncellemeler">
        <SettingRow icon="sync-outline" title="Güncelleme bildirimleri" subtitle="Yeni arayüz sessizce indirilir; yeni APK gerekirse haber verilir" value={settings.autoUpdateCheck} onValueChange={(v) => update({ autoUpdateCheck: v })} />
        {isUpdatePending ? <SettingRow icon="refresh-circle-outline" title="Güncelleme indirildi" subtitle="Yeniden başlatarak şimdi uygula" onPress={() => void applyOtaUpdate()} /> : null}
        <View className="flex-row items-center justify-between py-2">
          <Txt variant="small">
            Sürüm {currentVersion()}
            {getGithubRepo() ? ` · ${getGithubRepo()}` : ''}
          </Txt>
          {checking ? <ActivityIndicator color={theme.accent} /> : null}
        </View>
        <Button variant="ghost" icon="cloud-download-outline" label="Şimdi kontrol et" onPress={() => void checkUpdates()} disabled={checking} />
      </Section>

      <Txt variant="small" className="mt-6 text-center">
        NÛR · Ezan & Namaz Rehberi · Allah kabul etsin
      </Txt>
      <UpdateModal release={release} onClose={() => setRelease(null)} />
    </Screen>
  );
}
