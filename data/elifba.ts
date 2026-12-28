import { ayahText, type AyahRef } from '@/services/quranService';

/** Okunacak bir kare: harf, hece ya da kelime. */
export interface ElifbaCell {
  id: string;
  arabic: string;
  okunus: string;
  bilgi?: string;
  /** Telefonun sesine verilecek yazı (harflerde harfin adı) */
  say: string;
}

export interface Letter {
  id: string;
  ar: string;
  ad: string;
  /** Harfin Arapça adı (seslendirme için) */
  adAr: string;
  ses: 'ince' | 'kalın' | 'peltek' | 'kalın ve peltek' | 'değişken';
  mahrec: string;
  /** Üstün, esre, ötre okunuşu */
  hece: [string, string, string];
  /** Kendinden sonraki harfe bitişmez */
  bitismez?: boolean;
  /** Harfin geçtiği kısa ayet: gerçek tilavetten dinlemek için */
  ayet: AyahRef;
}

const L = (id: string, ar: string, ad: string, adAr: string, ses: Letter['ses'], mahrec: string, hece: Letter['hece'], surah: number, ayah: number, bitismez?: boolean): Letter => ({ id, ar, ad, adAr, ses, mahrec, hece, ayet: { surah, ayah }, bitismez });

export const LETTERS: Letter[] = [
  L('elif', 'ا', 'Elif', 'أَلِف', 'ince', 'Boğazın göğse en yakın yerinden çıkar.', ['e', 'i', 'ü'], 2, 1, true),
  L('be', 'ب', 'Be', 'بَاء', 'ince', 'İki dudak birbirine kapanarak çıkar.', ['be', 'bi', 'bü'], 111, 1),
  L('te', 'ت', 'Te', 'تَاء', 'ince', 'Dil ucu üst ön dişlerin dibine değer.', ['te', 'ti', 'tü'], 111, 1),
  L('se', 'ث', 'Se', 'ثَاء', 'peltek', 'Dil ucu dişlerin arasından hafifçe görünür.', ['se', 'si', 'sü'], 108, 1),
  L('cim', 'ج', 'Cim', 'جِيم', 'ince', 'Dilin ortası üst damağa değer.', ['ce', 'ci', 'cü'], 89, 1),
  L('ha', 'ح', 'Ha', 'حَاء', 'ince', 'Boğazın ortasından, hırıltısız ve nefesli çıkar.', ['ha', 'hi', 'hu'], 40, 1),
  L('hi', 'خ', 'Hı', 'خَاء', 'kalın', 'Boğazın ağza yakın yerinden hırıltılı çıkar.', ['ha', 'hı', 'hu'], 96, 2),
  L('dal', 'د', 'Dal', 'دَال', 'ince', 'Dil ucu üst ön dişlerin dibine değer.', ['de', 'di', 'dü'], 112, 2, true),
  L('zel', 'ذ', 'Zel', 'ذَال', 'peltek', 'Dil ucu dişlerin arasından hafifçe görünür.', ['ze', 'zi', 'zü'], 51, 1, true),
  L('ra', 'ر', 'Ra', 'رَاء', 'değişken', 'Dil ucu üst damağa değer. Üstün ve ötrede kalın, esrede ince okunur.', ['ra', 'ri', 'ru'], 10, 1, true),
  L('ze', 'ز', 'Ze', 'زَاي', 'ince', 'Dil ucu ön dişlere yaklaşır, keskin “z” sesidir.', ['ze', 'zi', 'zü'], 99, 1, true),
  L('sin', 'س', 'Sin', 'سِين', 'ince', 'Dil ucu ön dişlere yaklaşır, keskin “s” sesidir.', ['se', 'si', 'sü'], 36, 1),
  L('sin2', 'ش', 'Şın', 'شِين', 'ince', 'Dilin ortası üst damağa yaklaşır, ses ağıza yayılır.', ['şe', 'şi', 'şü'], 91, 1),
  L('sad', 'ص', 'Sad', 'صَاد', 'kalın', 'Sin ile aynı yerden, dil damağa yükselerek kalın çıkar.', ['sa', 'sı', 'su'], 7, 1),
  L('dad', 'ض', 'Dad', 'ضَاد', 'kalın', 'Dilin yan kenarı üst azı dişlere değer.', ['da', 'dı', 'du'], 93, 1),
  L('ti', 'ط', 'Tı', 'طَاء', 'kalın', 'Te ile aynı yerden, dil damağa yükselerek kalın çıkar.', ['ta', 'tı', 'tu'], 20, 1),
  L('zi', 'ظ', 'Zı', 'ظَاء', 'kalın ve peltek', 'Zel ile aynı yerden, dil damağa yükselerek kalın çıkar.', ['za', 'zı', 'zu'], 94, 3),
  L('ayn', 'ع', 'Ayn', 'عَيْن', 'ince', 'Boğazın ortasından, sıkılarak çıkar. Türkçede karşılığı yoktur.', ['a', 'i', 'u'], 19, 1),
  L('gayn', 'غ', 'Ğayn', 'غَيْن', 'kalın', 'Boğazın ağza yakın yerinden çıkar.', ['ğa', 'ğı', 'ğu'], 88, 1),
  L('fe', 'ف', 'Fe', 'فَاء', 'ince', 'Üst ön dişlerin ucu alt dudağın içine değer.', ['fe', 'fi', 'fü'], 89, 1),
  L('kaf', 'ق', 'Kaf', 'قَاف', 'kalın', 'Dilin en gerisi küçük dilin yanına değer.', ['ka', 'kı', 'ku'], 50, 1),
  L('kef', 'ك', 'Kef', 'كَاف', 'ince', 'Kafın biraz önünden, dilin gerisi damağa değerek çıkar.', ['ke', 'ki', 'kü'], 19, 1),
  L('lam', 'ل', 'Lam', 'لَام', 'ince', 'Dilin ucu ve yanı üst diş etlerine değer.', ['le', 'li', 'lü'], 2, 1),
  L('mim', 'م', 'Mim', 'مِيم', 'ince', 'Dudaklar kapanır, ses genizden de gelir.', ['me', 'mi', 'mü'], 2, 1),
  L('nun', 'ن', 'Nun', 'نُون', 'ince', 'Dil ucu üst diş etine değer, ses genizden de gelir.', ['ne', 'ni', 'nü'], 68, 1),
  L('vav', 'و', 'Vav', 'وَاو', 'ince', 'Dudaklar yuvarlanır, dişler dudağa değmez.', ['ve', 'vi', 'vü'], 95, 1, true),
  L('he', 'ه', 'He', 'هَاء', 'ince', 'Boğazın göğse en yakın yerinden, yumuşak bir nefesle çıkar.', ['he', 'hi', 'hü'], 20, 1),
  L('ye', 'ي', 'Ye', 'يَاء', 'ince', 'Dilin ortası üst damağa yaklaşır.', ['ye', 'yi', 'yü'], 19, 1),
];

const T = 'ـ';
/** Harfin yalnız, başta, ortada ve sonda yazılışı */
export const formsOf = (l: Letter): { yer: string; ar: string }[] => [
  { yer: 'Yalnız', ar: l.ar },
  { yer: 'Başta', ar: l.bitismez ? l.ar : l.ar + T },
  { yer: 'Ortada', ar: l.bitismez ? T + l.ar : T + l.ar + T },
  { yer: 'Sonda', ar: T + l.ar },
];

const [USTUN, ESRE, OTRE, IKI_USTUN, IKI_ESRE, IKI_OTRE, CEZM, SEDDE] = ['\u064E', '\u0650', '\u064F', '\u064B', '\u064D', '\u064C', '\u0652', '\u0651'];
/** Harekeli elif hemzeyle yazılır */
const base = (l: Letter, mark: string) => (l.id === 'elif' ? (mark === ESRE || mark === IKI_ESRE ? 'إ' : 'أ') : l.ar);
const VOWELS = /[aeıiuü]$/;
const kok = (okunus: string) => okunus.replace(VOWELS, '');
const cell = (id: string, arabic: string, okunus: string, bilgi?: string): ElifbaCell => ({ id, arabic, okunus, bilgi, say: arabic });

const hareke = (key: string, mark: string, i: 0 | 1 | 2) => LETTERS.map((l) => cell(`${key}-${l.id}`, base(l, mark) + mark, l.hece[i], `${l.ad}, ${l.ses}`));
const UZUN = { a: 'â', e: 'â', ı: 'î', i: 'î', u: 'û', ü: 'û' } as Record<string, string>;
const uzat = (s: string) => s.replace(VOWELS, (v) => UZUN[v]);
const saglam = LETTERS.filter((l) => l.id !== 'elif');
/** Cezmli ve şeddeli harften önceki "e/a": kalın ve boğaz harflerinde "a" */
const once = (l: Letter) => (l.id === 'ra' ? 'e' : l.hece[0].slice(-1));

export interface Rule {
  id: string;
  ad: string;
  aciklama: string;
  harfler?: string;
  /** Ayetten kelime aralığı [ilk, adet]: örnek metinden aynen alınır, elle yazılmaz */
  ornekler: { ref: AyahRef; ilk: number; adet: number; not: string }[];
}
export const ruleSample = (o: Rule['ornekler'][number]) =>
  ayahText(o.ref)
    .split(' ')
    .slice(o.ilk, o.ilk + o.adet)
    .join(' ');

const ex = (surah: number, ayah: number, ilk: number, adet: number, not: string) => ({ ref: { surah, ayah }, ilk, adet, not });

export type Lesson = { id: string; title: string; glyph: string; intro: string } & (
  | { kind: 'letters' }
  | { kind: 'forms' }
  | { kind: 'pairs'; pairs: { ids: string[]; fark: string }[] }
  | { kind: 'cells'; cells: ElifbaCell[]; columns: 3 | 4 }
  | { kind: 'rules'; rules: Rule[] }
);

export const LESSONS: Lesson[] = [
  { id: 'harfler', kind: 'letters', title: 'Harfler', glyph: 'ا', intro: 'Kur’an sağdan sola okunur ve 28 harften oluşur. Harfe dokun, adını dinle.' },
  { id: 'yazilis', kind: 'forms', title: 'Harflerin yazılışı', glyph: 'ـعـ', intro: 'Harfler kelimenin başında, ortasında ve sonunda farklı yazılır. Altı harf kendinden sonrakine bitişmez.' },
  {
    id: 'benzer',
    kind: 'pairs',
    title: 'Birbirine benzeyen sesler',
    glyph: 'س ص',
    intro: 'Türkçede tek harfle söylediğimiz sesler Arapçada ayrı harflerdir. Karışırsa anlam değişebilir.',
    pairs: [
      { ids: ['se', 'sin', 'sad'], fark: 'Se peltek, sin ince ve keskin, sad kalındır.' },
      { ids: ['zel', 'ze', 'zi'], fark: 'Zel peltek, ze keskin, zı hem kalın hem peltektir.' },
      { ids: ['ha', 'hi', 'he'], fark: 'Ha boğazın ortasından, hı hırıltılı, he göğse yakın yerden yumuşak çıkar.' },
      { ids: ['te', 'ti'], fark: 'Te ince, tı kalındır.' },
      { ids: ['kef', 'kaf'], fark: 'Kef ince, kaf kalın ve daha geriden çıkar.' },
      { ids: ['dal', 'dad'], fark: 'Dal ince ve dil ucuyla, dad kalın ve dilin yanıyla çıkar.' },
      { ids: ['elif', 'ayn'], fark: 'Elif boğazın en gerisinden, ayn boğazın ortasından sıkılarak çıkar.' },
    ],
  },
  { id: 'ustun', kind: 'cells', columns: 4, title: 'Üstün', glyph: 'بَ', intro: 'Harfin üstündeki eğik çizgi. İnce harfi “e”, kalın harfi “a” okutur.', cells: hareke('ustun', USTUN, 0) },
  { id: 'esre', kind: 'cells', columns: 4, title: 'Esre', glyph: 'بِ', intro: 'Harfin altındaki eğik çizgi. İnce harfi “i”, kalın harfi “ı” okutur.', cells: hareke('esre', ESRE, 1) },
  { id: 'otre', kind: 'cells', columns: 4, title: 'Ötre', glyph: 'بُ', intro: 'Harfin üstündeki küçük vav. İnce harfi “ü”, kalın harfi “u” okutur.', cells: hareke('otre', OTRE, 2) },
  {
    id: 'cezm',
    kind: 'cells',
    columns: 4,
    title: 'Cezm',
    glyph: 'أَبْ',
    intro: 'Harfin üstündeki küçük yuvarlak. Harfi önceki harekeye bağlar, tek başına okutmaz.',
    cells: saglam.map((l) => cell(`cezm-${l.id}`, `أَ${l.ar}${CEZM}`, l.id === 'ayn' ? 'a’' : once(l) + kok(l.hece[0]), `Hemze üstün, ${l.ad} cezimli`)),
  },
  {
    id: 'sedde',
    kind: 'cells',
    columns: 4,
    title: 'Şedde',
    glyph: 'أَبَّ',
    intro: 'Harfi iki kez okutur: önce cezimli, sonra harekeli.',
    cells: saglam.map((l) => cell(`sedde-${l.id}`, `أَ${l.ar}${SEDDE}${USTUN}`, l.id === 'ayn' ? 'a’a' : once(l) + kok(l.hece[0]) + l.hece[0], `${l.ad} şeddeli ve üstünlü`)),
  },
  {
    id: 'tenvin',
    kind: 'cells',
    columns: 3,
    title: 'Tenvin',
    glyph: 'بٌ',
    intro: 'İki üstün, iki esre ve iki ötre. Hecenin sonuna “n” sesi ekler.',
    cells: ['be', 'te', 'dal', 'ra', 'sin', 'sad', 'kaf', 'lam', 'mim', 'nun'].flatMap((id) => {
      const l = LETTERS.find((x) => x.id === id)!;
      return [
        cell(`tenvin1-${id}`, `${l.ar}${IKI_USTUN}ا`, `${l.hece[0]}n`, 'İki üstün: çoğunlukla sonuna bir elif yazılır'),
        cell(`tenvin2-${id}`, l.ar + IKI_ESRE, `${l.hece[1]}n`, 'İki esre'),
        cell(`tenvin3-${id}`, l.ar + IKI_OTRE, `${l.hece[2]}n`, 'İki ötre'),
      ];
    }),
  },
  {
    id: 'med',
    kind: 'cells',
    columns: 3,
    title: 'Uzatma harfleri',
    glyph: 'بَا',
    intro: 'Üstünden sonra elif, esreden sonra ye, ötreden sonra vav sesi bir elif miktarı uzatır.',
    cells: ['be', 'te', 'cim', 'ha', 'hi', 'ra', 'sin', 'sad', 'ti', 'ayn', 'kaf', 'kef', 'lam', 'nun', 'he'].flatMap((id) => {
      const l = LETTERS.find((x) => x.id === id)!;
      return [
        cell(`med1-${id}`, `${l.ar}${USTUN}ا`, uzat(l.hece[0]), 'Elif ile uzar'),
        cell(`med2-${id}`, `${l.ar}${ESRE}ي`, uzat(l.hece[1]), 'Ye ile uzar'),
        cell(`med3-${id}`, `${l.ar}${OTRE}و`, uzat(l.hece[2]), 'Vav ile uzar'),
      ];
    }),
  },
  {
    id: 'kelime',
    kind: 'cells',
    columns: 3,
    title: 'Kelime okuma',
    glyph: 'كَتَبَ',
    intro: 'Öğrendiklerini kelimelerde dene. Önce kendin oku, sonra dinle.',
    cells: [
      cell('w-ketebe', 'كَتَبَ', 'ketebe', 'Yazdı'),
      cell('w-alime', 'عَلِمَ', 'alime', 'Bildi'),
      cell('w-hamide', 'حَمِدَ', 'hamide', 'Övdü, hamdetti'),
      cell('w-secede', 'سَجَدَ', 'secede', 'Secde etti'),
      cell('w-halaka', 'خَلَقَ', 'haleka', 'Yarattı'),
      cell('w-nezele', 'نَزَلَ', 'nezele', 'İndi'),
      cell('w-kul', 'قُلْ', 'kul', 'De ki'),
      cell('w-rabbi', 'رَبِّ', 'rabbi', 'Rabbim, Rabbinin'),
      cell('w-hamdu', 'حَمْدُ', 'hamdü', 'Övgü'),
      cell('w-kitab', 'كِتَابٌ', 'kitâbün', 'Kitap'),
      cell('w-resul', 'رَسُولُ', 'rasûlü', 'Elçi'),
      cell('w-rahim', 'رَحِيمٌ', 'rahîmün', 'Çok merhametli'),
      cell('w-nur', 'نُورٌ', 'nûrun', 'Işık'),
      cell('w-cennet', 'جَنَّةٌ', 'cennetün', 'Cennet'),
      cell('w-salat', 'صَلَاةٌ', 'salâtün', 'Namaz'),
    ],
  },
  {
    id: 'tecvid-nun',
    kind: 'rules',
    title: 'Tecvid: sakin nun ve tenvin',
    glyph: 'نْ',
    intro: 'Cezimli nun ya da tenvinden sonra gelen harf, okunuşu değiştirir.',
    rules: [
      { id: 'izhar', ad: 'İzhar', aciklama: 'Nun açıkça okunur, tutulmaz.', harfler: 'ء ح خ ع غ ه', ornekler: [ex(1, 7, 2, 1, 'Nundan sonra ayn'), ex(106, 4, 5, 2, 'Nundan sonra hı')] },
      { id: 'ihfa', ad: 'İhfa', aciklama: 'Nun gizlenir, ses genizden bir buçuk elif kadar tutulur.', harfler: 'ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك', ornekler: [ex(113, 2, 0, 2, 'Nundan sonra şın'), ex(105, 4, 2, 2, 'Nundan sonra sin')] },
      { id: 'iklab', ad: 'İklab', aciklama: 'Nun mim sesine döner ve tutulur. Mushafta küçük bir mim ile gösterilir.', harfler: 'ب', ornekler: [ex(104, 4, 2, 1, 'Nundan sonra be'), ex(96, 15, 4, 2, 'Tenvinden sonra be')] },
      { id: 'idgam-g', ad: 'İdgam-ı mea’l-gunne', aciklama: 'Nun sonraki harfe katılır, ses genizden tutulur.', harfler: 'ي م ن و', ornekler: [ex(99, 7, 0, 2, 'Nundan sonra ye'), ex(111, 5, 3, 2, 'Nundan sonra mim')] },
      { id: 'idgam-b', ad: 'İdgam-ı bilâ gunne', aciklama: 'Nun sonraki harfe katılır, tutulmaz.', harfler: 'ل ر', ornekler: [ex(112, 4, 1, 2, 'Nundan sonra lam'), ex(2, 5, 3, 2, 'Nundan sonra ra')] },
    ],
  },
  {
    id: 'tecvid-harf',
    kind: 'rules',
    title: 'Tecvid: diğer harf kuralları',
    glyph: 'مْ',
    intro: 'Sakin mim, kalkale, ra ve elif-lam takısının okunuşu.',
    rules: [
      { id: 'ihfa-s', ad: 'Dudak ihfası', aciklama: 'Sakin mimden sonra be gelirse mim hafifçe tutulur.', harfler: 'ب', ornekler: [ex(105, 4, 0, 2, 'Mimden sonra be')] },
      { id: 'idgam-m', ad: 'Mim idgamı', aciklama: 'Sakin mimden sonra mim gelirse ikisi birleşir ve tutulur.', harfler: 'م', ornekler: [ex(106, 4, 1, 2, 'Mimden sonra mim')] },
      { id: 'gunne', ad: 'Şeddeli nun ve mim', aciklama: 'Şeddeli nun ve mim genizden tutularak okunur.', ornekler: [ex(114, 1, 3, 1, 'Şeddeli nun'), ex(108, 1, 0, 1, 'Şeddeli nun')] },
      { id: 'kalkale', ad: 'Kalkale', aciklama: 'Bu harfler cezimliyken ya da üzerinde durulunca hafifçe sektirilir.', harfler: 'ق ط ب ج د', ornekler: [ex(112, 1, 3, 1, 'Durunca dal sektirilir'), ex(113, 1, 3, 1, 'Durunca kaf sektirilir')] },
      { id: 'kameri', ad: 'Kamerî harfler', aciklama: 'Elif-lam takısının lamı okunur.', harfler: 'ا ب ج ح خ ع غ ف ق ك م ه و ي', ornekler: [ex(54, 1, 3, 1, 'Lam okunur: el-kamer')] },
      { id: 'semsi', ad: 'Şemsî harfler', aciklama: 'Lam okunmaz, sonraki harf şeddeli okunur.', harfler: 'ت ث د ذ ر ز س ش ص ض ط ظ ل ن', ornekler: [ex(91, 1, 0, 1, 'Lam okunmaz: ve’ş-şems')] },
      { id: 'ra', ad: 'Ra’nın kalın ve ince okunuşu', aciklama: 'Üstün ve ötrede kalın, esrede ince okunur.', ornekler: [ex(1, 1, 2, 1, 'Kalın ra'), ex(113, 2, 1, 1, 'İnce ra')] },
      { id: 'lafza', ad: '“Allah” lafzı', aciklama: 'Öncesi üstün ya da ötreyse lam kalın, esreyse ince okunur.', ornekler: [ex(112, 1, 1, 2, 'Kalın lam'), ex(1, 1, 0, 2, 'İnce lam')] },
    ],
  },
  {
    id: 'tecvid-med',
    kind: 'rules',
    title: 'Tecvid: uzatmalar',
    glyph: 'ـٓ',
    intro: 'Uzatma harfinden sonra hemze ya da sükûn gelirse ses daha çok uzar.',
    rules: [
      { id: 'tabii', ad: 'Medd-i tabiî', aciklama: 'Sonrasında hemze ya da sükûn yoktur, bir elif miktarı uzar.', ornekler: [ex(1, 4, 0, 1, 'Mâlik')] },
      { id: 'muttasil', ad: 'Medd-i muttasıl', aciklama: 'Uzatma harfi ile hemze aynı kelimededir, dört elif miktarı uzar.', ornekler: [ex(110, 1, 1, 1, 'Câe')] },
      { id: 'munfasil', ad: 'Medd-i munfasıl', aciklama: 'Hemze sonraki kelimenin başındadır. Dört elife kadar uzatılır.', ornekler: [ex(108, 1, 0, 2, 'İnnâ a’taynâke')] },
      { id: 'lazim', ad: 'Medd-i lâzım', aciklama: 'Uzatma harfinden sonra kalıcı sükûn ya da şedde gelir, dört elif miktarı uzar.', ornekler: [ex(1, 7, 8, 1, 'Ve le’d-dâllîn')] },
      { id: 'ariz', ad: 'Medd-i ârız', aciklama: 'Durunca oluşan sükûnla uzar, bir ile dört elif arası okunabilir.', ornekler: [ex(1, 2, 3, 1, 'Durunca: âlemîn')] },
      { id: 'lin', ad: 'Medd-i lîn', aciklama: 'Üstünden sonra cezimli vav ya da ye gelir ve kelimede durulur.', ornekler: [ex(106, 1, 1, 1, 'Durunca: Kureyş'), ex(106, 4, 6, 1, 'Durunca: havf')] },
    ],
  },
  {
    id: 'durak',
    kind: 'cells',
    columns: 3,
    title: 'Durak işaretleri',
    glyph: 'ۚ',
    intro: 'Ayet içindeki küçük işaretler nerede durulacağını gösterir. Bu mushaftaki işaretler:',
    cells: [
      { id: 'd-mim', arabic: 'ـۘ', okunus: 'Mim', bilgi: 'Durmak gerekir.', say: '' },
      { id: 'd-cim', arabic: 'ـۚ', okunus: 'Cim', bilgi: 'Durmak da geçmek de olur.', say: '' },
      { id: 'd-kala', arabic: 'ـۗ', okunus: 'Kalâ', bilgi: 'Durmak daha iyidir.', say: '' },
      { id: 'd-sala', arabic: 'ـۖ', okunus: 'Salâ', bilgi: 'Geçmek daha iyidir.', say: '' },
      { id: 'd-la', arabic: 'ـۙ', okunus: 'Lâ', bilgi: 'Durulmaz, durulursa geriden alınır.', say: '' },
      { id: 'd-muanaka', arabic: 'ـۛ', okunus: 'Üç nokta', bilgi: 'İki yerde bulunur. Birinde durulursa ötekinde durulmaz.', say: '' },
      { id: 'd-sekte', arabic: 'ـۜ', okunus: 'Sin', bilgi: 'Nefes almadan kısa bir duruş (sekte).', say: '' },
      { id: 'd-secde', arabic: '۩', okunus: 'Secde', bilgi: 'Bu ayet okununca ya da duyulunca tilavet secdesi yapılır.', say: '' },
    ],
  },
];
