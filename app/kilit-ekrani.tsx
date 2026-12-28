import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Alert, AppState, Platform, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { Icon } from '@/components/Icon';
import { Section } from '@/components/Section';
import { SettingRow } from '@/components/SettingRow';
import { Stepper } from '@/components/Stepper';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { LockBar } from '@/components/WidgetPreview';
import { useSettings } from '@/context/SettingsContext';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { isLockServiceEnabled, refreshLockOverlay } from '@/modules/nur-widget';
import { getBrandTip, openAccessibilitySettings, openAppDetails, openBatteryOptimization } from '@/services/batteryService';
import { LOCK_POSITION, type LockScreenSettings } from '@/services/settings';

const PREVIEW_HEIGHT = 430;

function Step({ n, title, text }: { n: number; title: string; text: string }) {
  const theme = useTheme();
  return (
    <View className="mb-4 flex-row">
      <View className="h-7 w-7 items-center justify-center rounded-full" style={{ backgroundColor: theme.accent + '2E' }}>
        <Txt variant="accent">{n}</Txt>
      </View>
      <View className="ml-3 flex-1">
        <Txt className="font-semibold">{title}</Txt>
        <Txt variant="muted" className="mt-0.5">
          {text}
        </Txt>
      </View>
    </View>
  );
}

export default function KilitEkraniScreen() {
  const { settings, update } = useSettings();
  const theme = useTheme();
  const now = useNow(1000);
  const lock = settings.lockScreen;
  const set = (patch: Partial<LockScreenSettings>) => update({ lockScreen: { ...lock, ...patch } });
  const [granted, setGranted] = useState(isLockServiceEnabled);
  const tip = getBrandTip();

  // Telefon ayarından dönünce izin durumunu yeniden oku
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setGranted(isLockServiceEnabled()));
    return () => sub.remove();
  }, []);

  const askPermission = () =>
    Alert.alert(
      'Erişilebilirlik izni gerekiyor',
      'Android, kilit ekranının üstüne çizmeye yalnızca bu izinle izin veriyor. NÛR bu izni sadece vakit çubuğunu göstermek için kullanır: ekranındaki yazıları okumaz, dokunuşlarını ve şifreni görmez, hiçbir veri göndermez. İstediğin zaman kapatabilirsin.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Kabul et ve aç', onPress: () => void openAccessibilitySettings() },
      ],
    );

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
    <SubScreen title="Kilit ekranı" subtitle="Telefonu açtığında, şifre girmeden önce sıradaki vakti gör. Samsung, Xiaomi ve diğer Android telefonlar için.">
      <GlassCard className="mt-5" dense>
        <SettingRow
          icon="lock-screen"
          title="Vakti kilit ekranında göster"
          subtitle={!lock.enabled ? 'Kapalı' : granted ? 'Açık' : 'Son adım: telefon izni bekleniyor'}
          value={lock.enabled}
          onValueChange={(v) => {
            set({ enabled: v });
            if (v && !granted) askPermission();
          }}
        />
      </GlassCard>

      {lock.enabled && !granted ? (
        <Section title="İzni aç">
          <Step n={1} title="Erişilebilirlik ayarını aç" text="“Yüklü uygulamalar” ya da “İndirilen uygulamalar” bölümünde NÛR kilit ekranı vakti’ni bulup aç." />
          <Step n={2} title="“Kısıtlanmış ayar” uyarısı çıkarsa" text="Uygulama bilgisi sayfasını aç, sağ üstteki üç noktaya dokun, “Kısıtlanmış ayarlara izin ver”i seç. Sonra 1. adımı tekrarla." />
          <Button icon="settings-outline" label="Erişilebilirlik ayarını aç" onPress={askPermission} />
          <Button className="mt-2" variant="ghost" icon="information-circle-outline" label="Uygulama bilgisini aç" onPress={() => void openAppDetails()} />
        </Section>
      ) : null}

      <Section title="Görünüm">
        <LinearGradient colors={['#1B2A3A', '#5D6470', '#B9B2B8']} style={{ alignSelf: 'center', width: '78%', height: PREVIEW_HEIGHT, borderRadius: 30, overflow: 'hidden', borderWidth: 1, borderColor: theme.glassBorder }}>
          <Text style={{ marginTop: 34, marginLeft: 22, fontSize: 48, fontWeight: '300', color: '#FFFFFF' }}>
            {String(now.getHours()).padStart(2, '0')}:{String(now.getMinutes()).padStart(2, '0')}
          </Text>
          <View style={{ position: 'absolute', left: 8, right: 8, top: (PREVIEW_HEIGHT * lock.position) / 100, transform: [{ scale: 0.86 }], transformOrigin: 'top' }}>
            <LockBar settings={settings} now={now} times={lock.times} />
          </View>
        </LinearGradient>
        <Txt variant="muted" className="mb-2 mt-5">
          Yukarıdan uzaklık
        </Txt>
        <Stepper value={lock.position} {...LOCK_POSITION} unit="%" onChange={(position) => set({ position })} />
        <Txt variant="muted" className="mb-2 mt-2">
          Çubuk şifre tuşlarının üstüne gelirse yukarı al. Tuşlar çubuğun altında kalsa da çalışır.
        </Txt>
        <SettingRow icon="list" title="Beş vaktin saatleri" subtitle="Kapatırsan yalnızca sıradaki vakit görünür" value={lock.times} onValueChange={(times) => set({ times })} />
        {granted ? <Button variant="ghost" icon="play" label="Ekranda 5 saniye göster" onPress={() => refreshLockOverlay(true)} /> : null}
      </Section>

      {lock.enabled ? (
        <Section title="Bir süre sonra kayboluyorsa">
          <View className="flex-row">
            <Icon name="battery-charging-outline" color={theme.accent} />
            <Txt variant="muted" className="ml-3 flex-1">
              {tip.brand} pil tasarrufu hizmeti kapatmış olabilir. {tip.steps}
            </Txt>
          </View>
          <Button className="mt-3" variant="ghost" icon="settings-outline" label="Pil ayarını aç" onPress={() => void openBatteryOptimization()} />
        </Section>
      ) : null}
    </SubScreen>
  );
}
