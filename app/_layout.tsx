import '../global.css';
import '@/services/backgroundTask';

import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import * as Updates from 'expo-updates';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { UpdateModal } from '@/components/UpdateModal';
import { WelcomeModal } from '@/components/WelcomeModal';
import { PrayerProvider } from '@/context/PrayerContext';
import { SettingsProvider, useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/hooks/useTheme';
import { playAdhan } from '@/services/audioService';
import { registerBackgroundRefresh } from '@/services/backgroundTask';
import { ensureChannels, promptExactAlarmIfNeeded, requestNotificationPermission, type NurNotificationData } from '@/services/notificationService';
import { applyOtaUpdate, checkForApkUpdate, type ApkRelease } from '@/services/updateService';

// Ön planda gelen bildirim: özel (kullanıcı MP3'ü) ezan seçiliyse sistem sesi yerine uygulama içinden çalınır.
Notifications.setNotificationHandler({
  handleNotification: async (n) => {
    const data = n.request.content.data as Partial<NurNotificationData>;
    const silent = data?.kind === 'adhan' && data.custom === true;
    return { shouldShowBanner: true, shouldShowList: true, shouldPlaySound: !silent, shouldSetBadge: false };
  },
});

function Bootstrap() {
  const { settings, ready } = useSettings();
  const theme = useTheme();
  const [release, setRelease] = useState<ApkRelease | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    void ensureChannels().catch(() => {});
    void requestNotificationPermission()
      .then((granted) => (granted ? promptExactAlarmIfNeeded() : undefined))
      .catch(() => {});
    void registerBackgroundRefresh();
    const sub = Notifications.addNotificationReceivedListener((n) => {
      const data = n.request.content.data as Partial<NurNotificationData>;
      if (data?.kind === 'adhan' && data.custom === true) void playAdhan(settingsRef.current);
    });
    return () => sub.remove();
  }, []);

  // 1) OTA: expo-updates açılışta yeni arayüzü sessizce indirir (ON_LOAD). İndirilince bir kez onay sorulur;
  //    "Sonra" denirse bir sonraki açılışta kendiliğinden uygulanır.
  const { isUpdatePending } = Updates.useUpdates();
  const otaPrompted = useRef(false);
  useEffect(() => {
    if (!ready || !settings.autoUpdateCheck || !isUpdatePending || otaPrompted.current) return;
    otaPrompted.current = true;
    Alert.alert('Güncelleme hazır', 'Yeni sürüm sessizce indirildi. Şimdi uygulansın mı? "Sonra" dersen bir sonraki açılışta kendiliğinden uygulanır.', [
      { text: 'Sonra', style: 'cancel' },
      { text: 'Şimdi uygula', onPress: () => void applyOtaUpdate() },
    ]);
  }, [ready, settings.autoUpdateCheck, isUpdatePending]);

  // 2) APK: sadece son release'in runtimeVersion'ı bu uygulamanınkinden farklıysa (yerel değişiklik) önerilir.
  useEffect(() => {
    if (!ready || !settings.autoUpdateCheck) return;
    const t = setTimeout(async () => {
      try {
        const r = await checkForApkUpdate();
        if (r) setRelease(r);
      } catch {
        // çevrimdışı
      }
    }, 4000);
    return () => clearTimeout(t);
  }, [ready, settings.autoUpdateCheck]);

  return (
    <>
      <StatusBar style={theme.mode === 'light' ? 'dark' : 'light'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg }, animation: settings.liteMode ? 'none' : 'fade' }}>
        <Stack.Screen name="(tabs)" />
      </Stack>
      <UpdateModal release={release} onClose={() => setRelease(null)} />
      <WelcomeModal visible={ready && !settings.onboardingDone} onDone={() => {}} />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <PrayerProvider>
          <Bootstrap />
        </PrayerProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
