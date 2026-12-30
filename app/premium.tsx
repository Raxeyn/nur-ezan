import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { View } from 'react-native';
import { type IconName } from '@/components/Icon';
import { Section } from '@/components/Section';
import { SettingRow } from '@/components/SettingRow';
import { SubScreen } from '@/components/SubScreen';
import { MarkaCami } from '@/components/taha/Marka';
import { Txt } from '@/components/Txt';
import { usePremium } from '@/context/PremiumContext';
import { PRICES, type PremiumFeature } from '@/services/premium';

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
            {owned ? 'Premium açık. Allah razı olsun.' : play ? `Aylık ${PRICES.monthly} ya da bir kez ${PRICES.lifetime}` : 'Bu sürümde hepsi sana açık.'}
          </Txt>
        </View>
        <MarkaCami size={104} />
      </LinearGradient>
      <Section title="Neler var?" dense>
        {FEATURES.map((f) => (
          <SettingRow key={f.id} icon={f.icon} title={f.title} subtitle={f.text} onPress={() => router.push(f.path)} />
        ))}
      </Section>
      <Txt variant="small" className="ml-1 mt-4">
        Ezan, vakitler, bildirimler, Kur’an, kıble, dualar, Benimle Kıl ve namaz takibi herkese ücretsizdir.
      </Txt>
    </SubScreen>
  );
}
