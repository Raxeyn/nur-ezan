import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { View } from 'react-native';
import { type IconName } from '@/components/Icon';
import { Section } from '@/components/Section';
import { SettingRow } from '@/components/SettingRow';
import { SubScreen } from '@/components/SubScreen';
import { MarkaCami } from '@/components/taha/Marka';
import { Txt } from '@/components/Txt';
import { HAS_LOCK_SCREEN } from '@/services/magaza';

const FEATURES: { icon: IconName; title: string; text: string; path: '/rapor' | '/hatim' | '/kaza-plani' | '/kart' | '/ana-ekran-gorunumu' | '/widget-ayar' | '/kilit-ekrani' }[] = [
  { icon: 'stats-chart-outline', title: 'Raporum', text: 'Namazların ay ay, yıl yıl nasıl gidiyor gör', path: '/rapor' },
  { icon: 'book-outline', title: 'Hatim planı', text: 'Bitirmek istediğin günü seç, her gün kaç sayfa okuyacağını söylesin', path: '/hatim' },
  { icon: 'calendar-outline', title: 'Kaza planı', text: 'Borcunun hangi gün biteceğini bil, günlük payını takip et', path: '/kaza-plani' },
  { icon: 'image-outline', title: 'Tebrik kartları', text: 'Kendi kartını tasarla, sevdiklerine gönder', path: '/kart' },
  { icon: 'grid-outline', title: 'Ana ekran görünümleri', text: 'On görünümden istediğini seç', path: '/ana-ekran-gorunumu' },
  { icon: 'color-palette-outline', title: 'Widget tasarımı', text: 'Rengi, saydamlığı, yazısı ve düzeni sana göre', path: '/widget-ayar' },
  ...(HAS_LOCK_SCREEN ? [{ icon: 'lock-screen' as const, title: 'Kilit ekranı', text: 'Sıradaki vakit, telefona her baktığında', path: '/kilit-ekrani' as const }] : []),
];

/** Taha tamamen ücretsizdir; bu sayfa dua ister ve özelliklere kısa yol verir. */
export default function DestekScreen() {
  return (
    <SubScreen title="Dualarınızı bekliyoruz">
      <LinearGradient colors={['#031A15', '#08302A', '#17493A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ marginTop: 18, borderRadius: 24, padding: 22, alignItems: 'center' }}>
        <MarkaCami size={112} />
        <Txt className="mt-4 text-center text-lg font-bold" style={{ color: '#FFF6E2' }}>
          Bu uygulamanın ücretlendirmesi bulunmamaktadır.
        </Txt>
        <Txt className="mt-3 text-center text-base" style={{ color: '#F0D9A0' }}>
          Tek ücretlendirme, dua etmenizdir. Dua ederseniz çok seviniriz.
        </Txt>
        <View style={{ width: 44, height: 1, marginVertical: 16, backgroundColor: '#E7C16766' }} />
        <Txt className="text-center text-sm" style={{ color: '#D5DDCF' }}>
          Uygulama sahibi olarak daha da geliştireceğim. Bu durum için desteğinize ve dualarınıza ihtiyacım var.
        </Txt>
      </LinearGradient>
      <Section title="Hepsi sana açık" dense>
        {FEATURES.map((f) => (
          <SettingRow key={f.path} icon={f.icon} title={f.title} subtitle={f.text} onPress={() => router.push(f.path)} />
        ))}
      </Section>
    </SubScreen>
  );
}
