import type { AudioSource } from 'expo-audio';

export interface ElifbaCell {
  id: string;
  arabic: string;
  okunus: string;
  kural: string;
  bilgi: string;
  audioSource?: AudioSource | null;
}

export interface ElifbaPage {
  page: number;
  title: string;
  subtitle: string;
  cells: ElifbaCell[];
}

export const ELIFBA_PAGES: ElifbaPage[] = [
  {
    page: 1,
    title: 'Harfler (1. Bölüm)',
    subtitle: 'Arapça harflerin isimleri ve mahreçleri (sağdan sola okuyun)',
    cells: [
      { id: 'elif', arabic: 'ا', okunus: 'Elif', kural: 'Boğazdan hafifçe çıkar', bilgi: 'İnce bir harftir, kendinden sonraki harfe bitişmez.' },
      { id: 'be', arabic: 'ب', okunus: 'Bâ', kural: 'Dudaktan çıkar', bilgi: 'Altında tek nokta vardır. İnce okunur.' },
      { id: 'te', arabic: 'ت', okunus: 'Tâ', kural: 'Dil ucu ön dişlerden', bilgi: 'Üzerinde yan yana iki nokta vardır.' },
      { id: 'se', arabic: 'ث', okunus: 'Peltek Sâ', kural: 'Peltek (dil ucu diş arası)', bilgi: 'Üzerinde üç nokta vardır; Türkçe "s" gibi değil, peltek okunur.' },
      { id: 'cim', arabic: 'ج', okunus: 'Cîm', kural: 'Dil ortası üst damaktan', bilgi: 'Ortasında tek nokta vardır. Net "c" sesiyle okunur.' },
      { id: 'ha', arabic: 'ح', okunus: 'Hâ', kural: 'Orta boğazdan hırıltısız', bilgi: 'Noktasızdır; boğazın ortasından nefesli çıkar.' },
      { id: 'hi', arabic: 'خ', okunus: 'Hı', kural: 'Boğazdan hırıltılı ve kalın', bilgi: 'Üzerinde tek nokta vardır. Kalın okunan bir harftir.' },
      { id: 'dal', arabic: 'د', okunus: 'Dâl', kural: 'Dil ucu üst ön diş kökünden', bilgi: 'Noktasızdır; kendinden sonraki harfe bitişmez.' },
      { id: 'zel', arabic: 'ذ', okunus: 'Peltek Zâl', kural: 'Peltek (dil ucu diş arası)', bilgi: 'Üzerinde tek nokta vardır; yumuşak ve peltek okunur.' },
      { id: 'ra', arabic: 'ر', okunus: 'Râ', kural: 'Dil ucu üst damaktan', bilgi: 'Üstün ve ötrede kalın, esrede ince okunur.' },
      { id: 'ze', arabic: 'ز', okunus: 'Zây', kural: 'Keskin "z" sesi', bilgi: 'Üzerinde tek nokta vardır; sonraki harfe bitişmez.' },
      { id: 'sin', arabic: 'س', okunus: 'Sîn', kural: 'Keskin ve ince "s"', bilgi: 'Üç dişli, noktasızdır. İnce okunur.' },
      { id: 'sin2', arabic: 'ش', okunus: 'Şîn', kural: 'İnce "ş" sesi', bilgi: 'Üzerinde üç nokta vardır.' },
      { id: 'sad', arabic: 'ص', okunus: 'Sâd', kural: 'Kalın "s" sesi', bilgi: 'Kalın harflerdendir; ağzı doldurarak okunur.' },
      { id: 'dad', arabic: 'ض', okunus: 'Dâd', kural: 'Kalın "d" sesi', bilgi: 'Dil yanının üst azı dişlere değmesiyle kalın çıkar.' },
    ],
  },
  {
    page: 2,
    title: 'Harfler (2. Bölüm)',
    subtitle: 'Kalan harfler ve okuma özellikleri',
    cells: [
      { id: 'ti', arabic: 'ط', okunus: 'Tı', kural: 'Kalın "t" sesi', bilgi: 'Kalın harflerdendir; "da"ya yakın değil, tok bir "t" ile okunur.' },
      { id: 'zi', arabic: 'ظ', okunus: 'Zı (Peltek & Kalın)', kural: 'Peltek ve kalın "z"', bilgi: 'Dil ucu dişler arasından kalın şekilde çıkar.' },
      { id: 'ayn', arabic: 'ع', okunus: 'Ayn', kural: 'Orta boğazdan sıkıştırarak', bilgi: 'Türkçede karşılığı yoktur; boğazın ortasından derinden çıkar.' },
      { id: 'gayn', arabic: 'غ', okunus: 'Ğayn', kural: 'Kalın "ğ" sesi', bilgi: 'Boğazın üst kısmından kalın ve hafif hırıltılı çıkar.' },
      { id: 'fe', arabic: 'ف', okunus: 'Fâ', kural: 'Üst diş alt dudağa', bilgi: 'Üzerinde tek nokta vardır; ince okunur.' },
      { id: 'kaf', arabic: 'ق', okunus: 'Kâf', kural: 'Kalın "k" sesi', bilgi: 'Küçük dil tarafından kalın çıkar; iki noktalıdır.' },
      { id: 'kef', arabic: 'ك', okunus: 'Kef', kural: 'İnce "k" sesi', bilgi: 'Dil ortasından ince okunur.' },
      { id: 'lam', arabic: 'ل', okunus: 'Lâm', kural: 'İnce "l" sesi', bilgi: 'Allah lafzında kalınlaşabilir; genelde ince okunur.' },
      { id: 'mim', arabic: 'م', okunus: 'Mîm', kural: 'Dudaktan "m" sesi', bilgi: 'Dudaklar birleşerek çıkar.' },
      { id: 'nun', arabic: 'ن', okunus: 'Nûn', kural: 'Genizden destekli "n"', bilgi: 'Üzerinde tek nokta vardır.' },
      { id: 'vav', arabic: 'و', okunus: 'Vâv', kural: 'Dudaklar büzülerek "v"', bilgi: 'Dişler dudağa değmeden dudaklar yuvarlanarak okunur.' },
      { id: 'he', arabic: 'ه', okunus: 'Hâ (Güzel He)', kural: 'Göğüsten yumuşak "h"', bilgi: 'Boğazın en altından yumuşak bir nefese benzer şekilde çıkar.' },
      { id: 'lamelif', arabic: 'لا', okunus: 'Lâm-Elif', kural: 'Birleşik okunuş', bilgi: 'Lâm ve Elif harflerinin birleşmiş şeklidir.' },
      { id: 'ye', arabic: 'ي', okunus: 'Yâ', kural: 'Dil ortasından "y"', bilgi: 'Altında iki nokta vardır; ince okunur.' },
    ],
  },
  {
    page: 3,
    title: 'Üstün (Fetha)',
    subtitle: 'Harfin üzerindeki eğik çizgi: ince harfi "e", kalın harfi "a" okutur',
    cells: [
      { id: 'f-e', arabic: 'أَ', okunus: 'E', kural: 'Üstün (İnce)', bilgi: 'Elif harfi üstün hareke ile "e" okunur.' },
      { id: 'f-be', arabic: 'بَ', okunus: 'Be', kural: 'Üstün (İnce)', bilgi: 'Bâ harfi üstün ile "be" diye okunur.' },
      { id: 'f-te', arabic: 'تَ', okunus: 'Te', kural: 'Üstün (İnce)', bilgi: 'Tâ harfi üstün ile "te" diye okunur.' },
      { id: 'f-se', arabic: 'ثَ', okunus: 'Se (Peltek)', kural: 'Üstün (Peltek)', bilgi: 'Peltek "se" şeklinde okunur.' },
      { id: 'f-ce', arabic: 'جَ', okunus: 'Ce', kural: 'Üstün (İnce)', bilgi: 'Cîm harfi üstün ile "ce" okunur.' },
      { id: 'f-ha', arabic: 'حَ', okunus: 'Ha', kural: 'Üstün (Boğazdan)', bilgi: 'Boğaz ortasından "ha" okunur.' },
      { id: 'f-ha2', arabic: 'خَ', okunus: 'Ha (Kalın)', kural: 'Üstün (Kalın)', bilgi: 'Kalın harf olduğu için "ha" şeklinde kalın okunur.' },
      { id: 'f-de', arabic: 'دَ', okunus: 'De', kural: 'Üstün (İnce)', bilgi: 'Dâl harfi üstün ile "de" okunur.' },
      { id: 'f-ra', arabic: 'رَ', okunus: 'Ra', kural: 'Üstün (Kalın)', bilgi: 'Râ harfi üstün harekede kalın ("ra") okunur.' },
      { id: 'f-sa', arabic: 'صَ', okunus: 'Sa', kural: 'Üstün (Kalın)', bilgi: 'Sâd kalın harf olduğu için "sa" okunur.' },
      { id: 'f-ka', arabic: 'قَ', okunus: 'Ka', kural: 'Üstün (Kalın)', bilgi: 'Kâf kalın harf olduğu için "ka" okunur.' },
      { id: 'f-ke', arabic: 'كَ', okunus: 'Ke', kural: 'Üstün (İnce)', bilgi: 'Kef ince harf olduğu için "ke" okunur.' },
    ],
  },
  {
    page: 4,
    title: 'Esre (Kesra) & Ötre (Damme)',
    subtitle: 'Esre "i/ı", Ötre "ü/u" sesini verir',
    cells: [
      { id: 'k-i', arabic: 'إِ', okunus: 'İ', kural: 'Esre (İnce)', bilgi: 'Harfin altındaki çizgi (esre) "i" sesi verir.' },
      { id: 'k-bi', arabic: 'بِ', okunus: 'Bi', kural: 'Esre (İnce)', bilgi: 'Örneğin "Bismillâh"taki "Bi" sesi.' },
      { id: 'k-ri', arabic: 'رِ', okunus: 'Ri', kural: 'Esre (İnce)', bilgi: 'Râ harfi esrede ince ("ri") okunur.' },
      { id: 'k-si', arabic: 'صِ', okunus: 'Sı', kural: 'Esre (Kalın)', bilgi: 'Kalın harf esrede "sı"ya yakın okunur.' },
      { id: 'd-u', arabic: 'أُ', okunus: 'Ü', kural: 'Ötre (İnce)', bilgi: 'Harfin üstündeki virgül benzeri işaret (ötre) "ü" okutur.' },
      { id: 'd-bu', arabic: 'بُ', okunus: 'Bü', kural: 'Ötre (İnce)', bilgi: 'Dudak ileri uzatılarak "bü" okunur.' },
      { id: 'd-su', arabic: 'صُ', okunus: 'Su', kural: 'Ötre (Kalın)', bilgi: 'Kalın harf ötrede "su" okunur.' },
      { id: 'd-ku', arabic: 'قُ', okunus: 'Ku', kural: 'Ötre (Kalın)', bilgi: 'Örneğin "Kul hüvallâhü" kelimesindeki "Ku" sesi.' },
    ],
  },
  {
    page: 5,
    title: 'Kelime Okuma Alıştırmaları',
    subtitle: '5. görseldeki gibi gerçek Kur’an kelimelerini okuyun (sağdan sola)',
    cells: [
      { id: 'w-ketebe', arabic: 'كَتَبَ', okunus: 'Ke-te-be', kural: 'Üç üstünlü fiil', bilgi: 'Anlamı: Yazdı. Üç harf de ince ve üstünlüdür.' },
      { id: 'w-alime', arabic: 'عَلِمَ', okunus: 'A-li-me', kural: 'Üstün + Esre + Üstün', bilgi: 'Anlamı: Bildi. Ayn harfi üstünle boğazdan "a" okunur.' },
      { id: 'w-hamide', arabic: 'حَمِدَ', okunus: 'Ha-mi-de', kural: 'Üstün + Esre + Üstün', bilgi: 'Anlamı: Hamd etti / övdü.' },
      { id: 'w-secde', arabic: 'سَجَدَ', okunus: 'Se-ce-de', kural: 'Üç ince harf', bilgi: 'Anlamı: Secde etti.' },
      { id: 'w-halaka', arabic: 'خَلَقَ', okunus: 'Ha-le-ka', kural: 'Kalın + İnce + Kalın', bilgi: 'Anlamı: Yarattı. Hı ve Kaf kalın, Lâm incedir.' },
      { id: 'w-fesecede', arabic: 'فَسَجَدَ', okunus: 'Fe-se-ce-de', kural: '4 harfli birleşik kelime', bilgi: 'Anlamı: Hemen secde etti.' },
      { id: 'w-resul', arabic: 'رَسُولُ', okunus: 'Ra-sû-lü', kural: 'Uzatma (Med Vâv)', bilgi: 'Anlamı: Elçi. Sîn harfi vâv ile iki elif miktarı uzatılır.' },
      { id: 'w-kitab', arabic: 'كِتَابٌ', okunus: 'Ki-tâ-bün', kural: 'Med Elif + Tenvin', bilgi: 'Anlamı: Kitap. Tâ elif ile uzatılır, sonu iki ötre ("ün") okunur.' },
      { id: 'w-rahman', arabic: 'رَحْمَٰنُ', okunus: 'Rah-mâ-nü', kural: 'Cezm + Çeker', bilgi: 'Anlamı: Rahmân (çok merhametli). Hâ cezm ile tutulur.' },
      { id: 'w-rahim', arabic: 'رَحِيمُ', okunus: 'Ra-hî-mü', kural: 'Uzatma (Med Yâ)', bilgi: 'Anlamı: Rahîm (pek bağışlayıcı). Hâ harfi yâ ile uzatılır.' },
      { id: 'w-abede', arabic: 'عَبَدَ', okunus: 'A-be-de', kural: 'Üç harfli kelime', bilgi: 'Anlamı: Kulluk / ibadet etti.' },
      { id: 'w-nezale', arabic: 'نَزَلَ', okunus: 'Ne-ze-le', kural: 'Üç ince harf', bilgi: 'Anlamı: İndi / nazil oldu.' },
    ],
  },
];
