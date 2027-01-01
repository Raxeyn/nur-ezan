import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { Icon, type IconName } from '@/components/Icon';
import { Section } from '@/components/Section';
import { SettingRow } from '@/components/SettingRow';
import { SubScreen } from '@/components/SubScreen';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';

type Item = { icon: IconName; title: string; hint: string; to: Href; /** Aramada bulunması için başka adları */ also?: string };
const dua = (bolum: string): Href => ({ pathname: '/dualar-ramazan', params: { bolum } });

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: 'Namaz',
    items: [
      { icon: 'person', title: 'Namaz rehberi', hint: 'Her vaktin namazı, adım adım ve sesli', to: '/benimle-kil', also: 'nasıl kılınır rekat' },
      { icon: 'water', title: 'Namaz abdesti', hint: '12 adım, hareketli ve sesli', to: '/abdest' },
      { icon: 'water', title: 'Gusül abdesti', hint: '11 adım, hareketli ve sesli', to: { pathname: '/abdest', params: { tur: 'gusul' } }, also: 'boy abdesti' },
      { icon: 'checkmark-circle-outline', title: 'Namaz takibi', hint: 'Kıldıklarını işaretle, serini gör', to: '/takip' },
      { icon: 'calculator-outline', title: 'Kaza planı', hint: 'Her gün birkaç namazla borcunu bitir', to: '/kaza-plani' },
      { icon: 'stats-chart-outline', title: 'Raporum', hint: 'Ay ay, gün gün namaz özetin', to: '/rapor', also: 'istatistik' },
      { icon: 'kaaba', title: 'Kıble', hint: 'Pusulayla kıble yönü', to: dua('kible'), also: 'pusula kabe' },
    ],
  },
  {
    title: 'Kur’an ve dua',
    items: [
      { icon: 'book-outline', title: 'Kur’an-ı Kerim', hint: 'Oku, dinle, meal ve Elif-Bâ', to: '/kuran', also: 'sure elifba arapça' },
      { icon: 'layers-outline', title: 'Hatim planı', hint: 'Günlere bölünmüş okuma planı', to: '/hatim' },
      { icon: 'sparkles-outline', title: 'Esmaül Hüsna', hint: 'Allah’ın 99 ismi', to: '/esma' },
      { icon: 'pray', title: 'Dualar', hint: 'Günlük dualar, okunuş ve anlam', to: dua('dualar') },
      { icon: 'tesbih', title: 'Zikirmatik', hint: 'Tesbih çek, hedefini tut', to: dua('zikir'), also: 'tespih' },
      { icon: 'book-text', title: 'Tâhâ', hint: 'Günün altı vaktine sûreden altı durak', to: '/taha' },
      { icon: 'radio-outline', title: 'Radyo', hint: 'Canlı Kur’an, ilahi ve sohbet', to: '/radyo' },
    ],
  },
  {
    title: 'Günler ve paylaşım',
    items: [
      { icon: 'calendar-outline', title: 'Dinî günler', hint: 'Kandiller, Ramazan ve bayramlar', to: dua('takvim'), also: 'hicri takvim kandil' },
      { icon: 'paper-plane-outline', title: 'Tebrik kartı', hint: 'Cuma, kandil ve bayram kartı gönder', to: '/kart', also: 'mesaj cuma' },
    ],
  },
  {
    title: 'Ezan ve bildirim',
    items: [
      { icon: 'music', title: 'Ezan sesi', hint: 'Ezan ve uyarı seslerini dinle, seç', to: '/ses-ayar' },
      { icon: 'notifications-outline', title: 'Bildirimler', hint: 'Her vakit için ses ve ön uyarı', to: '/bildirim-ayar' },
      { icon: 'alarm-outline', title: 'Ezan kontrolü', hint: 'Ezan geç ya da sessizse nedenini bulur', to: '/ezan-kontrol', also: 'çalmıyor gecikme' },
      { icon: 'location-outline', title: 'Konum ve vakitler', hint: 'İlini seç, dakika ekle ya da çıkar', to: '/konum', also: 'şehir' },
    ],
  },
  {
    title: 'Ekranın ve görünüm',
    items: [
      { icon: 'lock-screen', title: 'Kilit ekranı', hint: 'Arka planın değişmeden vakit kartı', to: '/kilit-ekrani' },
      { icon: 'grid-outline', title: 'Widget’lar', hint: 'Ana ekranına vakit kartı ekle', to: '/widget-ayar' },
      { icon: 'image-outline', title: 'Ana ekran görünümü', hint: 'Vakitler sayfasının düzenini seç', to: '/ana-ekran-gorunumu' },
      { icon: 'color-palette-outline', title: 'Temalar', hint: 'Renkler ve koyu görünüm', to: '/tema-ayar' },
      { icon: 'customize', title: 'Görünümü özelleştir', hint: 'Simgeler, cam etkisi, yazı boyutu, bölümler', to: '/gorunum' },
    ],
  },
  {
    title: 'Diğer',
    items: [
      { icon: 'save-outline', title: 'Yedekle ve geri yükle', hint: 'Ayarların ve ilerlemen', to: '/yedek' },
      { icon: 'shield-outline', title: 'Gizlilik', hint: 'Hangi bilgi nerede kalır', to: '/gizlilik' },
      { icon: 'heart-outline', title: 'Destek', hint: 'Taha tamamen ücretsiz', to: '/destek' },
    ],
  },
];

const fold = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/[’'-]/g, '').replace(/[âîû]/g, (c) => ({ â: 'a', î: 'i', û: 'u' })[c] ?? c);

/** Uygulamadaki her sayfa tek listede; kısa bir aramayla bulunur. */
export default function HepsiScreen() {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const q = fold(query.trim());
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter((x) => !q || fold(`${x.title} ${x.hint} ${x.also ?? ''}`).includes(q)) })).filter((g) => g.items.length > 0);

  return (
    <SubScreen back="Geri" title="Tüm özellikler">
      <View className="mt-4 flex-row items-center rounded-2xl px-4" style={{ backgroundColor: theme.fill, borderWidth: 1, borderColor: theme.glassBorder }}>
        <Icon name="search" size={18} color={theme.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Ara: kıble, gusül, kandil…"
          placeholderTextColor={theme.textMuted}
          className="ml-2 flex-1 py-3 text-base"
          style={{ color: theme.text }}
          accessibilityLabel="Özelliklerde ara"
          returnKeyType="search"
        />
      </View>
      {groups.map((g) => (
        <Section key={g.title} title={g.title} dense>
          {g.items.map((x) => (
            <SettingRow key={x.title} icon={x.icon} title={x.title} subtitle={x.hint} onPress={() => router.navigate(x.to)} />
          ))}
        </Section>
      ))}
      {groups.length === 0 ? (
        <Txt variant="muted" className="mt-6 text-center">
          Böyle bir şey bulunamadı. Daha kısa bir kelime dene.
        </Txt>
      ) : null}
    </SubScreen>
  );
}
