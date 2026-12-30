import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Alert, AppState, Dimensions, Image, Platform, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { Icon } from '@/components/Icon';
import { PremiumGate } from '@/components/PremiumGate';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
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
import { LOCK_BOTTOM_EDGE, LOCK_POSITION, type LockPlace, type LockScreenSettings, type LockStyle } from '@/services/settings';

const PREVIEW_HEIGHT = 460;
/** Çoğu telefonda saat, tarih ve hava bu yüzdenin üstünde kalır */
const CLOCK_BOTTOM = 42;
const BELOW_CLOCK = 45;

const pad = (n: number) => String(n).padStart(2, '0');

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
  // Kilit ekranı katmanı tüm ekrana göre yerleşir (pencere değil)
  const screen = Dimensions.get('screen');
  const scale = PREVIEW_HEIGHT / screen.height;

  // Telefon ayarından dönünce izin durumunu yeniden oku
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setGranted(isLockServiceEnabled()));
    return () => sub.remove();
  }, []);

  const askPermission = () =>
    Alert.alert(
      'Erişilebilirlik izni gerekiyor',
      'Android, kilit ekranının üstüne çizmeye yalnızca bu izinle izin veriyor. Taha bu izni sadece vakit çubuğunu göstermek için kullanır: ekranındaki yazıları okumaz, şifreni ve nereye dokunduğunu görmez, hiçbir veri göndermez. Yalnızca ekrana dokunulduğunu fark edip çekilir. İstediğin zaman kapatabilirsin.',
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
    <SubScreen title="Kilit ekranı" subtitle="Telefonuna her baktığında günün ayetini ve sıradaki vakte kalan süreyi gör. Samsung, Xiaomi ve diğer Android telefonlarda çalışır.">
      <PremiumGate feature="kilit" pitch="Telefonuna her baktığında sıradaki vakti ve kalan süreyi gör.">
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
            <Step n={1} title="Erişilebilirlik ayarını aç" text="“Yüklü uygulamalar” ya da “İndirilen uygulamalar” bölümünde Taha kilit ekranı vakti’ni bulup aç." />
            <Step n={2} title="“Kısıtlanmış ayar” uyarısı çıkarsa" text="Uygulama bilgisi sayfasını aç, sağ üstteki üç noktaya dokun, “Kısıtlanmış ayarlara izin ver”i seç. Sonra 1. adımı tekrarla." />
            <Button icon="settings-outline" label="Erişilebilirlik ayarını aç" onPress={askPermission} />
            <Button className="mt-2" variant="ghost" icon="information-circle-outline" label="Uygulama bilgisini aç" onPress={() => void openAppDetails()} />
          </Section>
        ) : null}

        <Section title="Görünüm">
          <Segmented<LockStyle>
            options={[
              { id: 'sade', label: 'Sade' },
              { id: 'kutu', label: 'Çubuk' },
            ]}
            value={lock.style}
            onChange={(style) => set({ style })}
          />
          <View className="mt-4" />
          {/* Telefonun gerçek ölçüsünde çizilip küçültülür: çubuk kilit ekranında da aynı yere gelir */}
          <View style={{ alignSelf: 'center', width: screen.width * scale, height: PREVIEW_HEIGHT, borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: theme.glassBorder }}>
            <LinearGradient colors={['#14263A', '#4A5B74', '#C98F6B']} style={{ width: screen.width, height: screen.height, transform: [{ scale }], transformOrigin: 'top left' }}>
              <Image source={require('../assets/images/widget/nur_art_mosque.png')} style={{ position: 'absolute', bottom: 0, alignSelf: 'center', width: screen.width * 1.5, height: (screen.width * 1.5 * 520) / 1000 }} tintColor="#1B2233" resizeMode="contain" />
              <Image source={require('../assets/images/widget/nur_art_glow.png')} style={{ position: 'absolute', bottom: 0, alignSelf: 'center', width: screen.width * 1.5, height: (screen.width * 1.5 * 520) / 1000 }} tintColor="#F6C878" resizeMode="contain" />
              <View style={{ position: 'absolute', top: '10%', left: 24 }}>
                <Text style={{ fontSize: 17, color: '#FFFFFF' }}>Tarih</Text>
                {[`${pad(now.getHours())}:${pad(now.getMinutes())}`, `${pad(now.getDate())}/${pad(now.getMonth() + 1)}`, '8°'].map((line, i) => (
                  <Text key={i} style={{ fontSize: screen.height * 0.075, lineHeight: screen.height * 0.088, fontWeight: '300', color: '#FFFFFF' }}>
                    {line}
                  </Text>
                ))}
              </View>
              <View style={{ position: 'absolute', alignSelf: 'center', width: screen.width - 28, height: '19%', top: '44%', borderRadius: 26, backgroundColor: 'rgba(24,24,26,0.85)', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 17, color: 'rgba(255,255,255,0.75)' }}>Müzik çalar ve bildirimler</Text>
              </View>
              <View style={{ position: 'absolute', alignSelf: 'center', width: Math.min(screen.width - 24, 420), ...(lock.place === 'alt' ? { bottom: (screen.height * (100 - LOCK_BOTTOM_EDGE)) / 100 } : { top: (screen.height * lock.position) / 100 }) }}>
                <LockBar settings={settings} now={now} times={lock.times} />
              </View>
            </LinearGradient>
          </View>
          {lock.place === 'elle' && lock.position < CLOCK_BOTTOM ? (
            <View className="mt-4">
              <Txt variant="muted">Çubuk bu yükseklikte telefonun saatine binebilir.</Txt>
              <Button className="mt-2" icon="chevron-down" label="Saatin altına al" onPress={() => set({ position: BELOW_CLOCK })} />
            </View>
          ) : null}
          <Txt variant="muted" className="mb-2 mt-5">
            Yeri
          </Txt>
          <Segmented<LockPlace>
            options={[
              { id: 'alt', label: 'Altta sabit' },
              { id: 'elle', label: 'Elle ayarla' },
            ]}
            value={lock.place}
            onChange={(place) => set({ place })}
          />
          {lock.place === 'elle' ? (
            <View className="mt-4">
              <Txt variant="muted" className="mb-2">
                Yukarıdan uzaklık
              </Txt>
              <Stepper value={lock.position} {...LOCK_POSITION} unit="%" onChange={(position) => set({ position })} />
            </View>
          ) : null}
          <Txt variant="muted" className="mb-2 mt-2">
            {lock.place === 'alt' ? 'Müzik çaların ve bildirimlerin altındaki boş alanda durur. ' : 'Orta kısma alırsan müzik çalar ve bildirimlerle üst üste gelebilir. '}
            Ekrana dokununca kaybolur: şifre girerken önünde durmaz. Ekranı kapatıp açınca yeniden gelir.
          </Txt>
          {lock.style === 'sade' ? <SettingRow icon="moon-star" title="Koyu zemin" subtitle="Yazılar her duvar kâğıdında rahat okunur" value={lock.backdrop} onValueChange={(backdrop) => set({ backdrop })} /> : null}
          <SettingRow icon="list" title="Beş vaktin saatleri" subtitle="Altına beş vaktin saatlerini ekler" value={lock.times} onValueChange={(times) => set({ times })} />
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
      </PremiumGate>
    </SubScreen>
  );
}
