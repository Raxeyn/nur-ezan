/**
 * Esmâ-i Hüsnâ: Allah'ın 99 güzel ismi, Tirmizî rivayetindeki yaygın sırayla.
 * Anlamlar kısa ve sade Türkçe ifadelerdir; bir kaynaktan alıntı değildir.
 */
export interface Esma {
  /** 1–99 */
  no: number;
  arabic: string;
  name: string;
  meaning: string;
}

const LIST: [arabic: string, name: string, meaning: string][] = [
  ['اللَّهُ', 'Allah', 'Tek ilah olan Rabbimizin özel ismi; bütün güzel isimleri kendinde toplar.'],
  ['الرَّحْمَٰنُ', 'Er-Rahmân', 'Dünyada bütün varlıklara ayırt etmeden merhamet eden.'],
  ['الرَّحِيمُ', 'Er-Rahîm', 'Âhirette inananlara özel merhametiyle karşılık veren.'],
  ['الْمَلِكُ', 'El-Melik', 'Bütün varlığın gerçek sahibi ve hükümdarı.'],
  ['الْقُدُّوسُ', 'El-Kuddûs', 'Her türlü eksiklikten uzak, tertemiz ve yüce olan.'],
  ['السَّلَامُ', 'Es-Selâm', 'Esenlik veren, kullarını selâmete çıkaran.'],
  ['الْمُؤْمِنُ', 'El-Mü’min', 'Güven veren, kendisine sığınanı koruyan.'],
  ['الْمُهَيْمِنُ', 'El-Müheymin', 'Her şeyi görüp gözeten ve koruması altında tutan.'],
  ['الْعَزِيزُ', 'El-Azîz', 'Yenilmeyen, her zaman üstün ve güçlü olan.'],
  ['الْجَبَّارُ', 'El-Cebbâr', 'Dilediğini yaptıran; kırılanı onaran, eksiği tamamlayan.'],
  ['الْمُتَكَبِّرُ', 'El-Mütekebbir', 'Büyüklükte eşi olmayan, azameti her şeyde görünen.'],
  ['الْخَالِقُ', 'El-Hâlık', 'Her şeyi bir ölçüye göre yoktan yaratan.'],
  ['الْبَارِئُ', 'El-Bâri’', 'Yarattıklarını kusursuz ve birbirine uyumlu var eden.'],
  ['الْمُصَوِّرُ', 'El-Musavvir', 'Her varlığa kendine özgü şekil ve özellik veren.'],
  ['الْغَفَّارُ', 'El-Gaffâr', 'Günahları tekrar tekrar bağışlayan.'],
  ['الْقَهَّارُ', 'El-Kahhâr', 'Her şeye üstün gelen, karşı konulamayan.'],
  ['الْوَهَّابُ', 'El-Vehhâb', 'Karşılık beklemeden bol bol bağışta bulunan.'],
  ['الرَّزَّاقُ', 'Er-Rezzâk', 'Bütün canlıların rızkını veren.'],
  ['الْفَتَّاحُ', 'El-Fettâh', 'Kapıları açan, zorlukları gideren, hakkıyla hükmeden.'],
  ['الْعَلِيمُ', 'El-Alîm', 'Gizli açık her şeyi bilen.'],
  ['الْقَابِضُ', 'El-Kâbıd', 'Dilediğine rızkı ve imkânı daraltan.'],
  ['الْبَاسِطُ', 'El-Bâsıt', 'Dilediğine rızkı ve imkânı genişleten.'],
  ['الْخَافِضُ', 'El-Hâfıd', 'Zalimleri ve kibirlileri alçaltan.'],
  ['الرَّافِعُ', 'Er-Râfi’', 'Dilediğini yükselten, şereflendiren.'],
  ['الْمُعِزُّ', 'El-Muiz', 'Dilediğine izzet ve itibar veren.'],
  ['الْمُذِلُّ', 'El-Müzil', 'Dilediğini zelil kılan, itibarını alan.'],
  ['السَّمِيعُ', 'Es-Semî’', 'Her sesi, her yakarışı işiten.'],
  ['الْبَصِيرُ', 'El-Basîr', 'Her şeyi bütün ayrıntısıyla gören.'],
  ['الْحَكَمُ', 'El-Hakem', 'Son hükmü veren, hakkı yerine getiren.'],
  ['الْعَدْلُ', 'El-Adl', 'Mutlak adalet sahibi, hiç zulmetmeyen.'],
  ['اللَّطِيفُ', 'El-Latîf', 'En ince işleri bilen, kullarına sezdirmeden iyilik eden.'],
  ['الْخَبِيرُ', 'El-Habîr', 'Her şeyin iç yüzünden haberdar olan.'],
  ['الْحَلِيمُ', 'El-Halîm', 'Cezada acele etmeyen, yumuşak davranan.'],
  ['الْعَظِيمُ', 'El-Azîm', 'Büyüklüğünü aklın kavrayamayacağı kadar yüce olan.'],
  ['الْغَفُورُ', 'El-Gafûr', 'Affı ve bağışlaması çok olan.'],
  ['الشَّكُورُ', 'Eş-Şekûr', 'Az iyiliğe çok karşılık veren.'],
  ['الْعَلِيُّ', 'El-Aliyy', 'Her şeyin üstünde, en yüce olan.'],
  ['الْكَبِيرُ', 'El-Kebîr', 'Büyüklükte benzeri olmayan.'],
  ['الْحَفِيظُ', 'El-Hafîz', 'Her şeyi koruyan, hiçbir şeyi kaybetmeyen.'],
  ['الْمُقِيتُ', 'El-Mukît', 'Her canlının gıdasını yaratıp ulaştıran.'],
  ['الْحَسِيبُ', 'El-Hasîb', 'Kullarını hesaba çeken; onlara yeten.'],
  ['الْجَلِيلُ', 'El-Celîl', 'Celâl ve ululuk sahibi.'],
  ['الْكَرِيمُ', 'El-Kerîm', 'Cömertliği sınırsız, ikramı bol olan.'],
  ['الرَّقِيبُ', 'Er-Rakîb', 'Her an gözetleyen, hiçbir şeyi gözden kaçırmayan.'],
  ['الْمُجِيبُ', 'El-Mücîb', 'Duaları kabul eden, isteklere karşılık veren.'],
  ['الْوَاسِعُ', 'El-Vâsi’', 'İlmi, rahmeti ve kudreti her şeyi kuşatan.'],
  ['الْحَكِيمُ', 'El-Hakîm', 'Her işi yerli yerinde ve hikmetle yapan.'],
  ['الْوَدُودُ', 'El-Vedûd', 'Kullarını seven ve sevilmeye en lâyık olan.'],
  ['الْمَجِيدُ', 'El-Mecîd', 'Şanı yüce, övgüye lâyık olan.'],
  ['الْبَاعِثُ', 'El-Bâis', 'Ölüleri dirilten, peygamberler gönderen.'],
  ['الشَّهِيدُ', 'Eş-Şehîd', 'Her yerde ve her zaman her şeye tanık olan.'],
  ['الْحَقُّ', 'El-Hakk', 'Varlığı hiç değişmeyen, gerçeğin ta kendisi.'],
  ['الْوَكِيلُ', 'El-Vekîl', 'Kendisine güvenenin işini en iyi yoluna koyan.'],
  ['الْقَوِيُّ', 'El-Kaviyy', 'Gücü sonsuz olan.'],
  ['الْمَتِينُ', 'El-Metîn', 'Çok sağlam, gücü hiç sarsılmayan.'],
  ['الْوَلِيُّ', 'El-Veliyy', 'İnananların dostu ve yardımcısı.'],
  ['الْحَمِيدُ', 'El-Hamîd', 'Her türlü övgüye lâyık olan.'],
  ['الْمُحْصِي', 'El-Muhsî', 'Sonsuz da olsa her şeyin sayısını bir bir bilen.'],
  ['الْمُبْدِئُ', 'El-Mübdi’', 'Varlıkları örneksiz olarak ilk defa yaratan.'],
  ['الْمُعِيدُ', 'El-Muîd', 'Varlıkları öldükten sonra yeniden yaratan.'],
  ['الْمُحْيِي', 'El-Muhyî', 'Hayat veren, dirilten.'],
  ['الْمُمِيتُ', 'El-Mümît', 'Ölümü yaratan, canlıların ömrünü sona erdiren.'],
  ['الْحَيُّ', 'El-Hayy', 'Her zaman diri olan, ölümsüz.'],
  ['الْقَيُّومُ', 'El-Kayyûm', 'Kendiliğinden var olan, bütün varlığı ayakta tutan.'],
  ['الْوَاجِدُ', 'El-Vâcid', 'Dilediğini dilediği an bulan, hiçbir şeye muhtaç olmayan.'],
  ['الْمَاجِدُ', 'El-Mâcid', 'Şanı büyük, cömertliği bol olan.'],
  ['الْوَاحِدُ', 'El-Vâhid', 'Bir olan; zâtında ve sıfatlarında ortağı bulunmayan.'],
  ['الصَّمَدُ', 'Es-Samed', 'Her şey kendisine muhtaç, kendisi hiçbir şeye muhtaç olmayan.'],
  ['الْقَادِرُ', 'El-Kâdir', 'Dilediğini dilediği gibi yapmaya gücü yeten.'],
  ['الْمُقْتَدِرُ', 'El-Muktedir', 'Kudretine hiçbir şeyin karşı koyamadığı.'],
  ['الْمُقَدِّمُ', 'El-Mukaddim', 'Dilediğini öne alan, ileri geçiren.'],
  ['الْمُؤَخِّرُ', 'El-Muahhir', 'Dilediğini sona bırakan, geri koyan.'],
  ['الْأَوَّلُ', 'El-Evvel', 'Varlığının başlangıcı olmayan.'],
  ['الْآخِرُ', 'El-Âhir', 'Varlığının sonu olmayan.'],
  ['الظَّاهِرُ', 'Ez-Zâhir', 'Varlığı eserleriyle apaçık belli olan.'],
  ['الْبَاطِنُ', 'El-Bâtın', 'Zâtı gözle görülemeyen, akılla kavranamayan.'],
  ['الْوَالِي', 'El-Vâlî', 'Bütün kâinatı tek başına yöneten.'],
  ['الْمُتَعَالِي', 'El-Müteâlî', 'Yaratılmışlara ait her özellikten yüce olan.'],
  ['الْبَرُّ', 'El-Berr', 'Kullarına iyiliği ve bağışı bol olan.'],
  ['التَّوَّابُ', 'Et-Tevvâb', 'Tövbeleri çokça kabul eden.'],
  ['الْمُنْتَقِمُ', 'El-Müntakim', 'Suçluları adaletiyle hak ettikleri cezaya çarptıran.'],
  ['الْعَفُوُّ', 'El-Afüvv', 'Günahları silen, çok affeden.'],
  ['الرَّءُوفُ', 'Er-Raûf', 'Çok şefkatli, çok esirgeyen.'],
  ['مَالِكُ الْمُلْكِ', 'Mâlikü’l-mülk', 'Mülkün tek ve gerçek sahibi.'],
  ['ذُو الْجَلَالِ وَالْإِكْرَامِ', 'Zü’l-celâli ve’l-ikrâm', 'Hem ululuk hem de ikram sahibi.'],
  ['الْمُقْسِطُ', 'El-Muksit', 'Her işi denk ve adaletli yapan.'],
  ['الْجَامِعُ', 'El-Câmi’', 'Dilediğini dilediği yerde ve zamanda bir araya getiren.'],
  ['الْغَنِيُّ', 'El-Ganiyy', 'Hiçbir şeye ihtiyacı olmayan, zenginliği sonsuz.'],
  ['الْمُغْنِي', 'El-Muğnî', 'Dilediğini zengin eden, ihtiyacını gideren.'],
  ['الْمَانِعُ', 'El-Mâni’', 'Dilemediği şeyin gerçekleşmesine engel olan.'],
  ['الضَّارُّ', 'Ed-Dârr', 'Hikmeti gereği zarar veren şeyleri de yaratan.'],
  ['النَّافِعُ', 'En-Nâfi’', 'Fayda veren şeyleri yaratan.'],
  ['النُّورُ', 'En-Nûr', 'Âlemleri aydınlatan, gönüllere nur veren.'],
  ['الْهَادِي', 'El-Hâdî', 'Doğru yolu gösteren, hidayet veren.'],
  ['الْبَدِيعُ', 'El-Bedî’', 'Eşsiz ve örneksiz güzellikte yaratan.'],
  ['الْبَاقِي', 'El-Bâkî', 'Varlığı sonsuza kadar süren.'],
  ['الْوَارِثُ', 'El-Vâris', 'Her şey yok olunca da var olan, mülkün son sahibi.'],
  ['الرَّشِيدُ', 'Er-Reşîd', 'Her işi doğru olan, doğru yolu gösteren.'],
  ['الصَّبُورُ', 'Es-Sabûr', 'Çok sabırlı, ceza vermekte acele etmeyen.'],
];

export const ESMA: Esma[] = LIST.map(([arabic, name, meaning], i) => ({ no: i + 1, arabic, name, meaning }));

/** Gelenekte karşılığıyla birlikte anılan isimler (Muiz ile Müzil gibi): listede vardır, tek başına günün ismi olmaz. */
const PAIRED = new Set([21, 23, 26, 62, 81, 90, 91]);
const DAILY = ESMA.filter((e) => !PAIRED.has(e.no));

/** Günün ismi: her gün sıradaki isim. */
export function esmaOfDay(date = new Date()): Esma {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return DAILY[day % DAILY.length];
}
