import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Linking, TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { GlassCard } from '@/components/GlassCard';
import { type IconName } from '@/components/Icon';
import { Section } from '@/components/Section';
import { SettingRow } from '@/components/SettingRow';
import { SubScreen } from '@/components/SubScreen';
import { MarkaCami } from '@/components/taha/Marka';
import { Txt } from '@/components/Txt';
import { usePremium } from '@/context/PremiumContext';
import { useTheme } from '@/hooks/useTheme';
import { LIFETIME, loadOffers, MONTHLY, SUBSCRIPTIONS_URL, type Offers, type PlanId } from '@/services/billing';
import { logWarn } from '@/services/http';
import { HAS_LOCK_SCREEN, PRICES, type PremiumFeature } from '@/services/premium';

const FEATURES: { id: PremiumFeature; icon: IconName; title: string; text: string; path: '/rapor' | '/hatim' | '/kaza-plani' | '/kart' | '/ana-ekran-gorunumu' | '/widget-ayar' | '/kilit-ekrani' }[] = [
  { id: 'rapor', icon: 'stats-chart-outline', title: 'Raporum', text: 'Namazların ay ay, yıl yıl nasıl gidiyor gör', path: '/rapor' },
  { id: 'hatim', icon: 'book-outline', title: 'Hatim planı', text: 'Bitirmek istediğin günü seç, her gün kaç sayfa okuyacağını söylesin', path: '/hatim' },
  { id: 'kazaPlani', icon: 'calendar-outline', title: 'Kaza planı', text: 'Borcunun hangi gün biteceğini bil, günlük payını takip et', path: '/kaza-plani' },
  { id: 'kart', icon: 'image-outline', title: 'Özel kartlar', text: 'Kart tasarlamak ücretsiz; Premium’da özel zeminler var ve Taha imzasını kaldırabilirsin', path: '/kart' },
  { id: 'gorunum', icon: 'grid-outline', title: 'Ana ekran görünümleri', text: 'On görünümün hepsi', path: '/ana-ekran-gorunumu' },
  { id: 'widget', icon: 'color-palette-outline', title: 'Widget tasarımı', text: 'Rengi, saydamlığı, yazısı ve düzeni sana göre', path: '/widget-ayar' },
  { id: 'kilit', icon: 'lock-screen', title: 'Kilit ekranı', text: 'Sıradaki vakit, telefona her baktığında', path: '/kilit-ekrani' },
];

export default function PremiumScreen() {
  const { store, owned } = usePremium();
  const play = store === 'play';
  return (
    <SubScreen title="Taha Premium">
      <LinearGradient colors={['#031A15', '#08302A', '#17493A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ marginTop: 18, borderRadius: 24, padding: 20, flexDirection: 'row', alignItems: 'center' }}>
        <View className="flex-1 pr-3">
          <Txt className="text-xl font-bold" style={{ color: '#FFF6E2' }}>
            İbadetini planla, ilerlemeni gör
          </Txt>
          <Txt className="mt-2 text-sm" style={{ color: '#D5DDCF' }}>
            {owned ? 'Premium açık. Allah razı olsun.' : play ? 'Reklam yok; sen destek oldukça Taha gelişir.' : 'Bu sürümde hepsi sana açık.'}
          </Txt>
        </View>
        <MarkaCami size={104} />
      </LinearGradient>
      {play ? <Plans /> : null}
      <Section title="Neler var?" dense>
        {FEATURES.filter((f) => f.id !== 'kilit' || HAS_LOCK_SCREEN).map((f) => (
          <SettingRow key={f.id} icon={f.icon} title={f.title} subtitle={f.text} onPress={() => router.push(f.path)} />
        ))}
      </Section>
      <Txt variant="small" className="ml-1 mt-4">
        Ezan, vakitler, bildirimler, Kur’an, kıble, dualar, Benimle Kıl ve namaz takibi herkese ücretsizdir.
      </Txt>
    </SubScreen>
  );
}

/** Fiyatlar Google Play'den gelir; gelene kadar bilinen fiyat gösterilir. */
function Plans() {
  const theme = useTheme();
  const { owned, plan, purchase, restore } = usePremium();
  const [offers, setOffers] = useState<Offers | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = () => {
    setFailed(false);
    loadOffers()
      .then((o) => {
        setOffers(o);
        setFailed(!o.monthly && !o.lifetime);
      })
      .catch((e) => {
        logWarn('premium', e);
        setFailed(true);
      });
  };
  useEffect(load, []);

  const run = async (job: () => Promise<void>, title: string) => {
    setBusy(true);
    try {
      await job();
    } catch (e) {
      logWarn('premium', e);
      Alert.alert(title, 'Google Play’e ulaşılamadı. İnternetini denetleyip tekrar dene.');
    } finally {
      setBusy(false);
    }
  };

  if (plan) {
    return plan === MONTHLY ? (
      <GlassCard className="mt-5">
        <Txt className="font-semibold">Aylık planın açık</Txt>
        <Txt variant="muted" className="mt-1">
          Planını Google Play’den istediğin an iptal edebilirsin.
        </Txt>
        <Button className="mt-3" variant="ghost" label="Aboneliğimi yönet" onPress={() => void Linking.openURL(SUBSCRIPTIONS_URL)} />
      </GlassCard>
    ) : null;
  }

  const option = (id: PlanId, title: string, price: string, note: string, ready: boolean, strong: boolean) => (
    <GlassCard className="mt-4" highlight={strong}>
      <View className="flex-row items-center">
        <View className="flex-1 pr-3">
          <Txt className="text-base font-semibold">{title}</Txt>
          <Txt variant="small" className="mt-0.5">
            {note}
          </Txt>
        </View>
        <Txt className="text-xl font-bold" style={{ color: theme.accent }}>
          {price}
        </Txt>
      </View>
      <Button className="mt-3" variant={strong ? 'primary' : 'ghost'} label={strong ? 'Ömür boyu al' : 'Aylık başlat'} disabled={!ready || busy} onPress={() => void run(() => purchase(id, offers!), 'Satın alma açılamadı')} />
    </GlassCard>
  );

  return (
    <View className="mt-1">
      {option(LIFETIME, 'Ömür boyu', offers?.lifetime?.price ?? PRICES.lifetime, 'Bir kez öde, hep kullan', Boolean(offers?.lifetime), true)}
      {option(MONTHLY, 'Aylık', offers?.monthly?.price ?? PRICES.monthly, 'Her ay yenilenir, istediğin an iptal et', Boolean(offers?.monthly), false)}
      {failed ? (
        <View className="mt-3">
          <Txt variant="muted">Fiyatlar Google Play’den alınamadı. İnternetini ve Play Store hesabını denetle.</Txt>
          <Button className="mt-2" variant="ghost" icon="refresh" label="Tekrar dene" onPress={load} />
        </View>
      ) : null}
      <Button
        className="mt-3"
        variant="ghost"
        label="Satın aldıklarımı geri getir"
        disabled={busy}
        onPress={() =>
          void run(async () => {
            const found = await restore();
            Alert.alert(found ? 'Premium açıldı' : 'Satın alma bulunamadı', found ? 'Bütün özellikler hazır.' : 'Bu Google hesabında Taha Premium görünmüyor. Satın aldığın hesapla giriş yaptığından emin ol.');
          }, 'Geri getirilemedi')
        }
      />
      <Txt variant="small" className="ml-1 mt-3">
        Ödeme Google Play hesabından alınır. Aylık plan, dönem bitmeden iptal edilmezse aynı fiyattan kendiliğinden yenilenir.
      </Txt>
      {owned ? null : <PremiumCode />}
    </View>
  );
}

/** Hediye Premium kodu; Google Play inceleme ekibi de kendi kodunu buraya girer. */
function PremiumCode() {
  const theme = useTheme();
  const { redeem } = usePremium();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  if (!open) return <Button className="mt-3" variant="ghost" label="Premium kodu (Review code)" onPress={() => setOpen(true)} />;
  return (
    <GlassCard className="mt-3">
      <Txt variant="small">Sana hediye edilen Premium kodunu yaz. (Google Play reviewers: enter your review code.)</Txt>
      <TextInput
        value={code}
        onChangeText={setCode}
        maxLength={40}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder="TAHA-XXXX-XXXX-XXXX-XXXX"
        placeholderTextColor={theme.textMuted}
        className="mt-3 rounded-2xl px-4 py-3 text-base"
        style={{ color: theme.text, backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder }}
        accessibilityLabel="Premium kodu"
      />
      <Button
        className="mt-3"
        label="Aç (Unlock)"
        disabled={!code.trim()}
        onPress={() => (redeem(code) ? Alert.alert('Premium açıldı', 'Bütün özellikler hazır. (Premium unlocked.)') : Alert.alert('Kod yanlış', 'Kodu denetleyip tekrar dene. (Wrong code.)'))}
      />
    </GlassCard>
  );
}
