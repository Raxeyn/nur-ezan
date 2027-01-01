import { Icon } from '@/components/Icon';
import { router } from 'expo-router';
import * as Updates from 'expo-updates';
import { useState } from 'react';
import { ActivityIndicator, Alert, TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { GlassCard } from '@/components/GlassCard';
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
import { requestNotificationPermission } from '@/services/notificationService';
import { STORE } from '@/services/magaza';
import { applyOtaUpdate, checkForApkUpdate, currentVersion, fetchOtaUpdate, interfaceDate, rollbackReason, type ApkRelease } from '@/services/updateService';

const NAME_SUGGESTIONS = ['Kardeşim', 'Efendim', 'Hocam', 'Canım'];

export default function AyarlarScreen() {
  const { settings, update } = useSettings();
  const { location } = usePrayer();
  const theme = useTheme();
  const [checking, setChecking] = useState(false);
  const [release, setRelease] = useState<ApkRelease | null>(null);
  const { isUpdatePending } = Updates.useUpdates();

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
      <PageHeader title="Ayarlar" subtitle="Taha’da reklam yok." />

      <GlassCard dense highlight>
        <SettingRow icon="grid-outline" title="Tüm özellikler" subtitle="Uygulamadaki her şey tek listede" onPress={() => router.push('/hepsi')} />
        <SettingRow icon="heart-outline" title="Taha tamamen ücretsiz" subtitle="Tek karşılığı duanız" onPress={() => router.push('/destek')} />
      </GlassCard>

      <Section title="Görünüm" dense>
        <SettingRow icon="customize" title="Görünümü özelleştir" subtitle="Tema, simgeler, cam etkisi ve ana ekran bölümleri" onPress={() => router.push('/gorunum')} />
        <SettingRow icon="leaf-outline" title="Hafif Mod" subtitle="Animasyonları kapatır; eski telefonlarda akıcılık ve pil kazandırır." value={settings.liteMode} onValueChange={(v) => update({ liteMode: v })} />
        <SettingRow icon="phone-portrait-outline" title="Titreşim" subtitle="Rehber, zikirmatik ve butonlarda dokunsal geri bildirim" value={settings.haptics} onValueChange={(v) => update({ haptics: v })} />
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
            <SettingRow icon="checkmark-circle-outline" title="Ezan kontrolü" subtitle="Ezan erken, geç ya da sessizse nedenini bulur; deneme ezanı çalar" onPress={() => router.push('/ezan-kontrol')} />
          </>
        ) : null}
      </Section>

      <Section title="Kilit ekranı ve widget’lar" dense>
        <SettingRow icon="lock-screen" title="Kilit ekranında vakit" subtitle="Arka planın değişmeden geri sayım ve vakitler" onPress={() => router.push('/kilit-ekrani')} />
        <SettingRow icon="grid-outline" title="Widget’lar" subtitle="13 tasarım: beğendiğini ana ekranına ekle" onPress={() => router.push('/widget-ayar')} />
      </Section>

      <Section title="Konum ve vakitler" dense>
        <SettingRow icon="location-outline" title={location.label} subtitle="Yerini değiştir, vakitlere dakika ekle ya da çıkar" onPress={() => router.push('/konum')} />
      </Section>

      <Section title="Verilerin" dense>
        <SettingRow icon="save-outline" title="Yedekle ve geri yükle" subtitle="Ayarlar, namaz takibi, zikir ve Kur’an ilerlemesi" onPress={() => router.push('/yedek')} />
        <SettingRow icon="shield-outline" title="Gizlilik" subtitle="Hangi bilgi nereye gider, ne telefonda kalır" onPress={() => router.push('/gizlilik')} />
      </Section>

      {STORE === 'play' ? (
        <Txt variant="small" className="mt-6 text-center">
          Sürüm {currentVersion()}
        </Txt>
      ) : (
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
      )}

      <Txt variant="small" className="mt-6 text-center">
        Taha · Ezan & Namaz Rehberi · Allah kabul etsin
      </Txt>
      <UpdateModal release={release} onClose={() => setRelease(null)} />
    </Screen>
  );
}
