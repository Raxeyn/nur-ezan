import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Updates from 'expo-updates';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Platform, Pressable, TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { SettingRow } from '@/components/SettingRow';
import { Txt } from '@/components/Txt';
import { UpdateModal } from '@/components/UpdateModal';
import { ADHAN_SOUNDS, ALERT_SOUNDS, type AdhanSoundId, type AlertSoundId } from '@/constants/sounds';
import { THEME_OPTIONS } from '@/constants/theme';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/hooks/useTheme';
import { playAdhan, playAlertSound, stopSound } from '@/services/audioService';
import { getBrandTip, openAutoStart, openBatteryOptimization, openExactAlarmSettings } from '@/services/batteryService';
import { isExactAlarmGranted, requestNotificationPermission, sendTestNotification } from '@/services/notificationService';
import { applyOtaUpdate, checkForApkUpdate, checkForOtaUpdate, currentVersion, getGithubRepo, type ApkRelease } from '@/services/updateService';

const NAME_SUGGESTIONS = ['Kardeşim', 'Efendim', 'Hocam', 'Canım'];

export default function AyarlarScreen() {
  const { settings, update } = useSettings();
  const { location, refresh, loading } = usePrayer();
  const theme = useTheme();
  const [name, setName] = useState(settings.appName);
  const [playing, setPlaying] = useState<AdhanSoundId | null>(null);
  const [playingAlert, setPlayingAlert] = useState<AlertSoundId | null>(null);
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

  const previewAlert = async (id: AlertSoundId) => {
    if (playingAlert === id) {
      stopSound();
      setPlayingAlert(null);
      return;
    }
    stopSound();
    setPlaying(null);
    if (id === 'sistem') {
      setPlayingAlert('sistem');
      return;
    }
    const res = await playAlertSound(id);
    setPlayingAlert(res.ok ? id : null);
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

  const enabledPrayers = Object.values(settings.prayerNotifs).filter((p) => p.enabled).length;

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
        <SettingRow
          icon="color-palette-outline"
          title="Tema ve Renkler"
          subtitle={`${THEME_OPTIONS.find((t) => t.id === settings.appTheme)?.label ?? 'Vakte Göre'} · yazı boyutu ve vurgu rengi`}
          onPress={() => router.push('/tema-ayar')}
        />
      </Section>

      <Section title="Karşılama">
        <SettingRow icon="hand-right-outline" title="Akıllı karşılama" subtitle="Ana ekranda saate göre Günaydın, İyi günler, İyi akşamlar…" value={settings.greetingEnabled} onValueChange={(v) => update({ greetingEnabled: v })} />
        {settings.greetingEnabled ? (
          <>
            <Txt variant="small" className="mb-1 mt-2">
              Hitap / isim
            </Txt>
            <TextInput
              value={settings.userName}
              onChangeText={(t) => update({ userName: t.slice(0, 24) })}
              onEndEditing={() => update({ userName: settings.userName.trim() })}
              maxLength={24}
              placeholder="Adın veya hitap şeklin (isteğe bağlı)"
              placeholderTextColor={theme.textMuted}
              className="rounded-2xl px-4 py-3 text-base"
              style={{ color: theme.text, backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder }}
              returnKeyType="done"
            />
            <View className="mt-2 flex-row flex-wrap gap-2">
              {NAME_SUGGESTIONS.map((n) => (
                <Chip key={n} label={n} active={settings.userName === n} onPress={() => update({ userName: settings.userName === n ? '' : n })} />
              ))}
            </View>
          </>
        ) : null}
        <SettingRow icon="sparkles-outline" title="Özel gün mesajları" subtitle="Cuma, Kandiller, Ramazan, Arefe ve Bayramlarda özel karşılama" value={settings.specialDayMessages} onValueChange={(v) => update({ specialDayMessages: v })} />
      </Section>

      <Section title="Ezan ve Bildirimler">
        <SettingRow
          icon="notifications-outline"
          title="Vakit bildirimleri"
          subtitle="Ana şalter: vakit girdiğinde ezan veya bildirim"
          value={settings.adhanEnabled}
          onValueChange={async (v) => {
            if (v) await requestNotificationPermission();
            update({ adhanEnabled: v });
          }}
        />
        {settings.adhanEnabled ? (
          <>
            <SettingRow
              icon="options-outline"
              title="Bildirimleri düzenle"
              subtitle={`Her vakit için ses, 5 dk uyarı, titreşim · ${enabledPrayers}/6 vakit açık`}
              onPress={() => router.push('/bildirim-ayar')}
            />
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
            <SettingRow icon="paper-plane-outline" title="Test bildirimi gönder" subtitle="5 saniye içinde Akşam vaktinin ayarlarıyla örnek bildirim" onPress={() => void sendTestNotification(settings)} />
          </>
        ) : null}
      </Section>

      <Section title="Ana Ekran Widget'ı">
        <SettingRow icon="grid-outline" title="Widget'ı düzenle" subtitle="Renk, saydamlık, yazı boyutu, sayaç, kompakt/geniş ve gösterilecek vakitler" onPress={() => router.push('/widget-ayar')} />
      </Section>

      <Section title="Varsayılan Ezan Sesi" hint="Vakit bazında farklı bir ses seçmediğiniz her vakitte bu ses çalar.">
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

      <Section title="Varsayılan Bildirim Sesi" hint="Bildirim sesi seçeneğini kullanan vakitlerde bu ses çalar. Her vakit için Bildirimleri Düzenle bölümünden farklı ses seçebilirsiniz.">
        <SettingRow
          icon={settings.preAlertSound === 'sistem' ? 'radio-button-on' : 'radio-button-off'}
          title="Sistem Sesi"
          subtitle="Telefonun varsayılan bildirim sesi"
          onPress={() => {
            stopSound();
            setPlayingAlert(null);
            update({ preAlertSound: 'sistem' });
          }}
        />
        {ALERT_SOUNDS.map((s) => (
          <SettingRow
            key={s.id}
            icon={settings.preAlertSound === s.id ? 'radio-button-on' : 'radio-button-off'}
            title={s.label}
            subtitle={settings.preAlertSound === s.id ? 'Varsayılan bildirim sesi seçili' : 'Bildirim sesi'}
            onPress={() => update({ preAlertSound: s.id })}
            right={
              <Pressable onPress={() => void previewAlert(s.id)} hitSlop={10}>
                <Ionicons name={playingAlert === s.id ? 'stop-circle' : 'play-circle'} size={30} color={theme.accent} />
              </Pressable>
            }
          />
        ))}
        <Txt variant="small" className="mt-2">Bu seçim ezan seslerini değiştirmez. Bildirimleri Düzenle bölümünde her vakte özel ses atayabilirsiniz.</Txt>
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
