import { Icon } from '@/components/Icon';
import { router } from 'expo-router';
import * as Updates from 'expo-updates';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Platform, Pressable, TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { SettingRow } from '@/components/SettingRow';
import { Txt } from '@/components/Txt';
import { UpdateModal } from '@/components/UpdateModal';
import { ADHAN_SOUNDS, ALERT_SOUNDS } from '@/constants/sounds';
import { HOME_VIEWS } from '@/constants/homeViews';
import { THEME_OPTIONS } from '@/constants/theme';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/hooks/useTheme';
import { getBrandTip, openAutoStart, openBatteryOptimization, openExactAlarmSettings } from '@/services/batteryService';
import { isExactAlarmGranted, requestNotificationPermission, sendTestNotification } from '@/services/notificationService';
import { applyOtaUpdate, checkForApkUpdate, currentVersion, fetchOtaUpdate, interfaceDate, rollbackReason, type ApkRelease } from '@/services/updateService';

const NAME_SUGGESTIONS = ['Kardeşim', 'Efendim', 'Hocam', 'Canım'];

export default function AyarlarScreen() {
  const { settings, update } = useSettings();
  const { location, refresh, loading } = usePrayer();
  const theme = useTheme();
  const [name, setName] = useState(settings.appName);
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
    const v = nameRef.current.trim() || 'Taha';
    if (v !== savedNameRef.current) update({ appName: v });
  }, [update]);
  useEffect(() => () => commitName(), [commitName]);

  useEffect(() => setName(settings.appName), [settings.appName]);

  // Tam zamanlı alarm izni durumu (ayarlardan dönünce yeniden okunur)
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const read = () => void isExactAlarmGranted().then(setExactAlarm);
    read();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && read());
    return () => sub.remove();
  }, []);

  const uiDate = interfaceDate();
  const rollback = rollbackReason();
  const checkUpdates = async () => {
    setChecking(true);
    try {
      if (isUpdatePending || (await fetchOtaUpdate())) {
        Alert.alert('Yeni sürüm indi', 'Taha yeniden açılınca kullanmaya başlayacaksın.', [{ text: 'Yeniden aç', onPress: () => void applyOtaUpdate() }], { cancelable: false });
        return;
      }
      const r = await checkForApkUpdate({ force: true });
      if (r) setRelease(r);
      else Alert.alert('Güncelsiniz', `Sürüm ${currentVersion()}${uiDate ? `, arayüz ${uiDate}` : ''}. Daha yenisi yok.`);
    } catch (e) {
      Alert.alert('Kontrol edilemedi', `İnternet bağlantını denetleyip yeniden dene.\n\nAyrıntı: ${e instanceof Error ? e.message.slice(0, 200) : 'bilinmiyor'}`);
    } finally {
      setChecking(false);
    }
  };

  const soundLabel =
    [...ADHAN_SOUNDS, ...ALERT_SOUNDS].find((x) => x.id === settings.adhanSound)?.label ?? (settings.adhanSound === 'custom' ? (settings.customSound?.name ?? 'Özel MP3') : 'Telefonun bildirim sesi');
  const enabledPrayers = Object.values(settings.prayerNotifs).filter((p) => p.enabled).length;

  return (
    <Screen>
      <PageHeader title="Ayarlar" subtitle="Taha ücretsizdir; reklam ve abonelik yok." />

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
          placeholder="Taha"
          placeholderTextColor={theme.textMuted}
          className="rounded-2xl px-4 py-3 text-base"
          style={{ color: theme.text, backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder }}
          returnKeyType="done"
        />
        <SettingRow icon="leaf-outline" title="Hafif Mod" subtitle="Animasyonları kapatır; eski telefonlarda akıcılık ve pil kazandırır." value={settings.liteMode} onValueChange={(v) => update({ liteMode: v })} />
        <SettingRow icon="phone-portrait-outline" title="Titreşim" subtitle="Rehber, zikirmatik ve butonlarda dokunsal geri bildirim" value={settings.haptics} onValueChange={(v) => update({ haptics: v })} />
        <SettingRow
          icon="grid-outline"
          title="Ana ekran görünümü"
          subtitle={`${HOME_VIEWS.find((v) => v.id === settings.homeView)?.label} · ${HOME_VIEWS.length} görünüm`}
          onPress={() => router.push('/ana-ekran-gorunumu')}
        />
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

      <Section title="Ezan ve bildirimler" dense>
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
        <SettingRow icon="music" title="Ezan ve bildirim sesi" subtitle={soundLabel} onPress={() => router.push('/ses-ayar')} />
        {settings.adhanEnabled ? (
          <>
            <SettingRow
              icon="options-outline"
              title="Bildirimleri düzenle"
              subtitle={`Akıllı bildirimler, ses, ön uyarı, titreşim · ${enabledPrayers}/6 vakit açık`}
              onPress={() => router.push('/bildirim-ayar')}
            />
            <SettingRow
              icon="pin-outline"
              title="Bildirim panelinde vakit kartı"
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

      <Section title="Kilit ekranı ve widget'lar" dense>
        <SettingRow icon="lock-screen" title="Kilit ekranında vakit" subtitle={settings.lockScreen.enabled ? 'Açık' : 'Şifre girmeden önce sıradaki vakti gör'} onPress={() => router.push('/kilit-ekrani')} />
        <SettingRow icon="grid-outline" title="Widget'ı düzenle" subtitle="Camili veya sade görünüm, renk, saydamlık, sayaç" onPress={() => router.push('/widget-ayar')} />
      </Section>

      <Section title="Konum">
        <SettingRow icon="location-outline" title={location.label} subtitle="Vakitler Diyanet yöntemiyle hesaplanır, 30 gün çevrimdışı saklanır." />
        <Button variant="ghost" icon="locate-outline" label={loading ? 'Yenileniyor…' : 'Konumu ve vakitleri yenile'} onPress={() => void refresh({ force: true, relocate: true })} disabled={loading} />
      </Section>

      {Platform.OS === 'android' ? (
        <Section title="Pil ve arka plan">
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

      <Section title="Verilerin" dense>
        <SettingRow icon="save-outline" title="Yedekle ve geri yükle" subtitle="Ayarlar, namaz takibi, zikir ve Kur’an ilerlemesi" onPress={() => router.push('/yedek')} />
        <SettingRow icon="shield-outline" title="Gizlilik" subtitle="Hangi bilgi nereye gider, ne telefonda kalır" onPress={() => router.push('/gizlilik')} />
      </Section>

      <Section title="Güncellemeler">
        <SettingRow icon="sync-outline" title="Otomatik güncelleme" subtitle="Yenilikler kendiliğinden iner ve uygulanır; yeni APK çıkınca bildirim gelir" value={settings.autoUpdateCheck} onValueChange={(v) => update({ autoUpdateCheck: v })} />
        {isUpdatePending ? <SettingRow icon="refresh-circle-outline" title="Güncelleme indirildi" subtitle="Yeniden başlatarak şimdi uygula" onPress={() => void applyOtaUpdate()} /> : null}
        <View className="flex-row items-center justify-between py-2">
          <Txt variant="small">
            Sürüm {currentVersion()}
            {uiDate ? `, arayüz ${uiDate}` : ''}
          </Txt>
          {checking ? <ActivityIndicator color={theme.accent} /> : null}
        </View>
        {rollback ? (
          <Txt variant="small" className="mb-3" style={{ color: theme.danger }}>
            Son güncelleme açılamadı, önceki arayüze dönüldü. Neden: {rollback.slice(0, 200)}
          </Txt>
        ) : null}
        <Button variant="ghost" icon="cloud-download-outline" label="Şimdi kontrol et" onPress={() => void checkUpdates()} disabled={checking} />
      </Section>

      <Txt variant="small" className="mt-6 text-center">
        Taha · Ezan & Namaz Rehberi · Allah kabul etsin
      </Txt>
      <UpdateModal release={release} onClose={() => setRelease(null)} />
    </Screen>
  );
}
