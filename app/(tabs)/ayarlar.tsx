import { Icon } from '@/components/Icon';
import { router } from 'expo-router';
import * as Updates from 'expo-updates';
import { useState } from 'react';
import { ActivityIndicator, Alert, TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { SettingRow } from '@/components/SettingRow';
import { Txt } from '@/components/Txt';
import { UpdateModal } from '@/components/UpdateModal';
import { ADHAN_SOUNDS, ALERT_SOUNDS } from '@/constants/sounds';
import { usePrayer } from '@/context/PrayerContext';
import { useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/hooks/useTheme';
import { requestNotificationPermission } from '@/services/notificationService';
import { STORE } from '@/services/magaza';
import { applyOtaUpdate, checkForApkUpdate, currentVersion, fetchOtaUpdate, interfaceDate, rollbackReason, type ApkRelease } from '@/services/updateService';

export default function AyarlarScreen() {
  const { settings, update } = useSettings();
  const { location } = usePrayer();
  const theme = useTheme();
  const [more, setMore] = useState(false);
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
      <PageHeader title="Ayarlar" />

      <Section title="Ezan" dense>
        <SettingRow
          icon="notifications-outline"
          title="Ezan okunsun"
          subtitle={settings.adhanEnabled ? `Açık, ${enabledPrayers} vakitte` : 'Kapalı'}
          value={settings.adhanEnabled}
          onValueChange={async (v) => {
            if (v) await requestNotificationPermission();
            update({ adhanEnabled: v });
          }}
        />
        <SettingRow icon="music" title="Ezan sesi" subtitle={soundLabel} onPress={() => router.push('/ses-ayar')} />
        <SettingRow icon="checkmark-circle-outline" title="Ezan kontrolü" subtitle="Ezan geç ya da sessizse nedenini bulur" onPress={() => router.push('/ezan-kontrol')} />
        <SettingRow icon="location-outline" title="Konum" subtitle={location.label} onPress={() => router.push('/konum')} />
      </Section>

      <Section title="Ekran" dense>
        <SettingRow icon="lock-screen" title="Kilit ekranı" subtitle="Vakitleri telefon kilitliyken de gör" onPress={() => router.push('/kilit-ekrani')} />
        <SettingRow icon="grid-outline" title="Widget’lar" subtitle="Ana ekranına vakit kartı ekle" onPress={() => router.push('/widget-ayar')} />
        <SettingRow icon="customize" title="Görünüm" subtitle="Renkler, simgeler ve ana ekran" onPress={() => router.push('/gorunum')} />
      </Section>

      <GlassCard className="mt-5" dense>
        <SettingRow icon="options-outline" title="Diğer ayarlar" subtitle="Bildirimler, isim, yedek, gizlilik" onPress={() => setMore((v) => !v)} right={<Icon name={more ? 'chevron-down' : 'chevron-forward'} size={18} color={theme.textMuted} />} />
      </GlassCard>

      {more ? (
        <>
          <Section title="Bildirimler" dense>
            <SettingRow icon="options-outline" title="Vakitleri tek tek ayarla" subtitle="Ses, titreşim ve vakitten önce uyarı" onPress={() => router.push('/bildirim-ayar')} />
            <SettingRow
              icon="pin-outline"
              title="Vakit kartı"
              subtitle="Bildirim panelinde geri sayım ve vakitler"
              value={settings.stickyBarEnabled ?? true}
              onValueChange={async (v) => {
                if (v) await requestNotificationPermission();
                update({ stickyBarEnabled: v });
              }}
            />
            <SettingRow icon="heart-outline" title="Ayet ve hadis" subtitle="Ezan bildiriminde kısa bir söz" value={settings.showHadithInNotifications ?? true} onValueChange={(v) => update({ showHadithInNotifications: v })} />
            <SettingRow icon="sparkles-outline" title="Cuma ve kandil mesajları" value={settings.specialDayMessages} onValueChange={(v) => update({ specialDayMessages: v })} />
          </Section>

          <Section title="Kullanım">
            <Txt variant="small" className="mb-1">
              Sana nasıl seslenelim?
            </Txt>
            <TextInput
              value={settings.userName}
              onChangeText={(t) => update({ userName: t.slice(0, 24) })}
              onEndEditing={() => update({ userName: settings.userName.trim() })}
              maxLength={24}
              placeholder="Adın (isteğe bağlı)"
              placeholderTextColor={theme.textMuted}
              className="mb-2 rounded-2xl px-4 py-3 text-base"
              style={{ color: theme.text, backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder }}
              returnKeyType="done"
            />
            <SettingRow icon="leaf-outline" title="Hafif mod" subtitle="Eski telefonlarda daha hızlı çalışır" value={settings.liteMode} onValueChange={(v) => update({ liteMode: v })} />
            <SettingRow icon="phone-portrait-outline" title="Titreşim" value={settings.haptics} onValueChange={(v) => update({ haptics: v })} />
          </Section>

          <Section title="Verilerin" dense>
            <SettingRow icon="save-outline" title="Yedekle ve geri yükle" onPress={() => router.push('/yedek')} />
            <SettingRow icon="shield-outline" title="Gizlilik" onPress={() => router.push('/gizlilik')} />
          </Section>
        </>
      ) : null}

      <GlassCard className="mt-4" dense>
        <SettingRow icon="heart-outline" title="Taha tamamen ücretsiz" subtitle="Tek karşılığı duanız" onPress={() => router.push('/destek')} />
      </GlassCard>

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
