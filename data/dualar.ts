export type DuaKategori = 'sabah' | 'huzur' | 'sifa';

export interface Dua {
  id: string;
  kategori: DuaKategori;
  baslik: string;
  arabic: string;
  okunus: string;
  anlam: string;
  kaynak?: string;
  tekrar?: number;
}

export const DUA_KATEGORILERI: { id: DuaKategori; label: string; icon: string }[] = [
  { id: 'sabah', label: 'Sabah', icon: 'sunny-outline' },
  { id: 'huzur', label: 'Huzur', icon: 'leaf-outline' },
  { id: 'sifa', label: 'Şifa', icon: 'heart-outline' },
];

export const DUALAR: Dua[] = [
  {
    id: 'sabah-1', kategori: 'sabah', baslik: 'Sabaha Erdik',
    arabic: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ',
    okunus: 'Asbahnâ ve asbaha’l-mülkü lillâh, ve’l-hamdü lillâh.',
    anlam: 'Sabaha erdik; mülk de Allah’ın olarak sabaha erdi. Hamd Allah’a mahsustur.', kaynak: 'Müslim',
  },
  {
    id: 'sabah-2', kategori: 'sabah', baslik: 'Seninle Sabahladık',
    arabic: 'اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ',
    okunus: 'Allâhümme bike asbahnâ ve bike emseynâ ve bike nahyâ ve bike nemûtü ve ileyke’n-nüşûr.',
    anlam: 'Allah’ım! Seninle sabaha, seninle akşama erdik. Seninle yaşar, seninle ölürüz. Dönüş sanadır.', kaynak: 'Tirmizî',
  },
  {
    id: 'sabah-3', kategori: 'sabah', baslik: 'Korunma Duası', tekrar: 3,
    arabic: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    okunus: 'Bismillâhillezî lâ yedurru mea’smihî şey’ün fi’l-ardı ve lâ fi’s-semâi ve hüve’s-semîu’l-alîm.',
    anlam: 'İsmi anıldığında yerde ve gökte hiçbir şeyin zarar veremediği Allah’ın adıyla. O her şeyi işiten ve bilendir.', kaynak: 'Ebû Dâvûd, Tirmizî',
  },
  {
    id: 'huzur-1', kategori: 'huzur', baslik: 'Allah Bize Yeter',
    arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    okunus: 'Hasbünallâhü ve ni’me’l-vekîl.',
    anlam: 'Allah bize yeter; O ne güzel vekildir.', kaynak: 'Âl-i İmrân 3:173',
  },
  {
    id: 'huzur-2', kategori: 'huzur', baslik: 'Göğsümü Genişlet',
    arabic: 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي',
    okunus: 'Rabbi’şrah lî sadrî ve yessir lî emrî.',
    anlam: 'Rabbim! Göğsümü genişlet, işimi bana kolaylaştır.', kaynak: 'Tâhâ 20:25-26',
  },
  {
    id: 'huzur-3', kategori: 'huzur', baslik: 'Hz. Yûnus’un Duası',
    arabic: 'لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ',
    okunus: 'Lâ ilâhe illâ ente sübhâneke innî küntü mine’z-zâlimîn.',
    anlam: 'Senden başka ilah yoktur. Seni tenzih ederim. Ben gerçekten kendine zulmedenlerden oldum.', kaynak: 'Enbiyâ 21:87',
  },
  {
    id: 'sifa-1', kategori: 'sifa', baslik: 'Şifa Duası',
    arabic: 'اللَّهُمَّ رَبَّ النَّاسِ أَذْهِبِ الْبَأْسَ اشْفِ أَنْتَ الشَّافِي لَا شِفَاءَ إِلَّا شِفَاؤُكَ شِفَاءً لَا يُغَادِرُ سَقَمًا',
    okunus: 'Allâhümme Rabbe’n-nâs, ezhibi’l-be’s, işfi ente’ş-Şâfî, lâ şifâe illâ şifâük, şifâen lâ yüğâdiru sekamâ.',
    anlam: 'Ey insanların Rabbi Allah’ım! Sıkıntıyı gider, şifa ver; şifa veren sensin. Senin şifandan başka şifa yoktur. Hiçbir hastalık bırakmayan bir şifa ver.', kaynak: 'Buhârî',
  },
  {
    id: 'sifa-2', kategori: 'sifa', baslik: 'Hz. Eyyûb’un Duası',
    arabic: 'أَنِّي مَسَّنِيَ الضُّرُّ وَأَنتَ أَرْحَمُ الرَّاحِمِينَ',
    okunus: 'Ennî messeniye’d-durru ve ente erhamü’r-râhimîn.',
    anlam: 'Başıma bu dert geldi; sen ise merhametlilerin en merhametlisisin.', kaynak: 'Enbiyâ 21:83',
  },
  {
    id: 'sifa-3', kategori: 'sifa', baslik: 'Şifayı Veren O’dur',
    arabic: 'وَإِذَا مَرِضْتُ فَهُوَ يَشْفِينِ',
    okunus: 'Ve izâ meridtü fe hüve yeşfîn.',
    anlam: 'Hastalandığımda bana şifa veren O’dur.', kaynak: 'Şuarâ 26:80',
  },
];
