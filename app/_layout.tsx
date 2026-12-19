import '../global.css';
import '@/services/backgroundTask';

import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { UpdateModal } from '@/components/UpdateModal';
import { WelcomeModal } from '@/components/WelcomeModal';
import { PrayerProvider } from '@/context/PrayerContext';
import { SettingsProvider, useSettings } from '@/context/SettingsContext';
import { playAdhan } from '@/services/audioService';
import { registerBackgroundRefresh } from '@/services/backgroundTask';
import { ensureChannels, requestNotificationPermission, type NurNotificationData } from '@/services/notificationService';
import { applyOtaUpdate, checkForApkUpdate, checkForOtaUpdate, type ApkRelease } from '@/services/updateService';

let customSoundActive = false;

// Ön planda gelen bildirim: özel ses seçiliyse sistem sesi yerine uygulama içinden çalınır.
Notifications.setNotificationHandler({
  handleNotification: async (n) => {
    const data = n.request.content.data as Partial<NurNotificationData>;
    const silent = data?.kind === 'adhan' && customSoundActive;
    return { shouldShowBanner: true, shouldShowList: true, shouldPlaySound: !silent, shouldSetBadge: false };
  },
});

function Bootstrap() {
  const { settings, ready } = useSettings();
  const [release, setRelease] = useState<ApkRelease | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  customSoundActive = settings.adhanSound === 'custom' && !!settings.customSound;

  useEffect(() => {
    void ensureChannels();
    void requestNotificationPermission();
    void registerBackgroundRefresh();
    const sub = Notifications.addNotificationReceivedListener((n) => {
      const data = n.request.content.data as Partial<NurNotificationData>;
      if (data?.kind === 'adhan' && customSoundActive) void playAdhan(settingsRef.current);
    });
    return () => sub.remove();
  }, []);

  // Çift katmanlı güncelleme: önce OTA (JS), sonra GitHub Releases (APK)
  useEffect(() => {
    if (!ready || !settings.autoUpdateCheck) return;
    const t = setTimeout(async () => {
      if (await checkForOtaUpdate()) {
        Alert.alert('Güncelleme hazır', 'Arayüz güncellemesi indirildi. Şimdi yeniden başlatılsın mı?', [
          { text: 'Sonra', style: 'cancel' },
          { text: 'Yeniden başlat', onPress: () => void applyOtaUpdate() },
        ]);
      }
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
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0B0E1A' }, animation: settings.liteMode ? 'none' : 'fade' }}>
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
