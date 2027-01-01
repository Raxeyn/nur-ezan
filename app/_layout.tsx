import '../global.css';
import '@/services/backgroundTask';

import { AmiriQuran_400Regular } from '@expo-google-fonts/amiri-quran/400Regular';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { router, Stack } from 'expo-router';
import * as Updates from 'expo-updates';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { IpucuBalonu } from '@/components/IpucuBalonu';
import { UpdateModal } from '@/components/UpdateModal';
import { WelcomeModal } from '@/components/WelcomeModal';
import { PrayerProvider } from '@/context/PrayerContext';
import { SettingsProvider, useSettings } from '@/context/SettingsContext';
import { TrackerProvider, useTracker } from '@/context/TrackerContext';
import { ARABIC_FONT } from '@/constants/typography';
import { customSoundChannel } from '@/modules/nur-widget';
import { ThemeProvider, useTheme } from '@/hooks/useTheme';
import { playAdhan } from '@/services/audioService';
import { registerBackgroundRefresh } from '@/services/backgroundTask';
import { ACTION_PRAYED, dismissOldGreetings, ensureChannels, promptExactAlarmIfNeeded, requestNotificationPermission, type NurNotificationData } from '@/services/notificationService';
import { migrateQuranCache } from '@/services/quranService';
import type { TrackedPrayer } from '@/services/prayerTracker';
import { applyOtaUpdate, checkForApkUpdate, type ApkRelease } from '@/services/updateService';

// Ön planda gelen bildirim: özel (kullanıcı MP3'ü) ezan seçiliyse sistem sesi yerine uygulama içinden çalınır.
Notifications.setNotificationHandler({
  handleNotification: async (n) => {
    const data = n.request.content.data as Partial<NurNotificationData>;
    const silent = data?.kind === 'adhan' && data.custom === true;
    return { shouldShowBanner: true, shouldShowList: true, shouldPlaySound: !silent, shouldSetBadge: false };
  },
});

/** Güncelleme açılıştan sonra bu süre içinde inerse sormadan uygulanır */
const AUTO_APPLY_MS = 6000;

function Bootstrap() {
  const { settings, ready, update } = useSettings();
  const { mark } = useTracker();
  const theme = useTheme();
  const [release, setRelease] = useState<ApkRelease | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    void ensureChannels().catch(() => {});
    void registerBackgroundRefresh();
    void migrateQuranCache();
    const sub = Notifications.addNotificationReceivedListener((n) => {
      const data = n.request.content.data as Partial<NurNotificationData>;
      if (data?.kind === 'adhan' && data.custom === true) void playAdhan(settingsRef.current);
    });
    return () => sub.remove();
  }, []);

  // İlk kurulumda izinleri karşılama ekranı sırayla sorar; sonraki açılışlarda yalnızca eksik olan sorulur
  const onboarded = ready && settings.onboardingDone;
  const adhanOn = settings.adhanEnabled;
  const welcomed = useRef<boolean | null>(null);
  useEffect(() => {
    if (!ready) return;
    const first = welcomed.current === false; // karşılama az önce bitti: o zaten sordu
    welcomed.current = onboarded;
    if (!onboarded || first || !adhanOn) return;
    void requestNotificationPermission()
      .then((granted) => (granted ? promptExactAlarmIfNeeded() : undefined))
      .catch(() => {});
  }, [ready, onboarded, adhanOn]);

  // Dünden kalan cuma / kandil tebriği bildirim panelinde durmasın
  useEffect(() => {
    const clean = () => void dismissOldGreetings().catch(() => {});
    clean();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && clean());
    return () => sub.remove();
  }, []);

  // Eski sürümde seçilmiş özel ezan dosyası: uygulama kapalıyken de çalsın diye kendi kanalına bağlanır
  const own = settings.customSound;
  useEffect(() => {
    if (!ready || !own?.uri || own.channelId) return;
    void customSoundChannel(own.uri, own.name).then((channelId) => channelId && update({ customSound: { ...own, channelId } }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, own?.uri]);

  // Bildirime dokunma: "Kıldım" düğmesi vakti işaretler, namaz sonrası bildirim Takip'i, vakit bildirimleri ana ekranı,
  // hicrî gün bildirimi takvimi, güncelleme bildirimi güncellemeyi açar.
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!ready || !response) return;
    const data = response.notification.request.content.data as Partial<NurNotificationData>;
    if (!data?.kind) return;
    Notifications.clearLastNotificationResponse();
    if (data.kind === 'kabul') {
      if (response.actionIdentifier === ACTION_PRAYED && data.prayer && data.prayer !== 'gunes' && data.date) {
        mark(data.date, data.prayer as TrackedPrayer, 'kilindi');
      }
      router.navigate('/takip');
    } else if (data.kind === 'hijri') {
      router.navigate({ pathname: '/dualar-ramazan', params: { bolum: 'takvim' } });
    } else if (data.kart) {
      router.navigate({ pathname: '/kart', params: { tur: data.kart } });
    } else if (data.kind !== 'update') {
      router.navigate('/');
    } else if (data.update === 'apk') {
      void checkForApkUpdate({ force: true })
        .then((r) => r && setRelease(r))
        .catch(() => {});
    }
  }, [ready, response, mark]);

  // 1) OTA: expo-updates açılışta yeni arayüzü sessizce indirir (ON_LOAD). Açılışın ilk saniyelerinde inerse hemen
  //    kendiliğinden uygulanır; daha geç inerse (kullanıcı bir şey yapıyor olabilir) sorulur, "Sonra" denirse
  //    bir sonraki açılışta uygulanır.
  const startedAt = useRef(Date.now());
  const { isUpdatePending } = Updates.useUpdates();
  const otaPrompted = useRef(false);
  useEffect(() => {
    if (!ready || !settings.autoUpdateCheck || !isUpdatePending || otaPrompted.current) return;
    otaPrompted.current = true;
    if (Date.now() - startedAt.current < AUTO_APPLY_MS) {
      void applyOtaUpdate().catch(() => {});
      return;
    }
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
      <IpucuBalonu />
      <UpdateModal release={release} onClose={() => setRelease(null)} />
      <WelcomeModal visible={ready && !settings.onboardingDone} onDone={() => {}} />
    </>
  );
}

export { AppErrorBoundary as ErrorBoundary } from '@/components/AppErrorBoundary';

export default function RootLayout() {
  // Arapça metin yazı tipi; yüklenene kadar sistem yazı tipi görünür, açılış bekletilmez
  useFonts({ [ARABIC_FONT]: AmiriQuran_400Regular });
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <PrayerProvider>
          <ThemeProvider>
            <TrackerProvider>
              <Bootstrap />
            </TrackerProvider>
          </ThemeProvider>
        </PrayerProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
