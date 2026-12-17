/**
 * "Benimle Kıl" rehberinin içerik ve akış motoru (Hanefî mezhebi / Diyanet uygulaması).
 * Erkek ve kadınlar için farklı olan duruşlar (eller, rükû, secde, oturuş) ayrı anlatılır.
 */
export type Hoca = 'erkek' | 'kadin';
export type Posture = 'niyet' | 'kiyam' | 'ruku' | 'kavme' | 'secde' | 'celse' | 'kade' | 'selam';

/** Üstteki postür akış şeridinde gösterilen ana duruşlar */
export const POSTURE_STRIP: { id: Posture; label: string }[] = [
  { id: 'kiyam', label: 'Kıyam' },
  { id: 'ruku', label: 'Rükû' },
  { id: 'secde', label: 'Secde' },
  { id: 'kade', label: 'Ka’de' },
];

export function stripPosture(p: Posture): Posture {
  if (p === 'niyet' || p === 'kavme') return p === 'niyet' ? 'kiyam' : 'ruku';
  if (p === 'celse') return 'secde';
  if (p === 'selam') return 'kade';
  return p;
}

export interface Okuma {
  arabic: string;
  okunus: string;
  anlam: string;
  tekrar?: number;
  /** okumanın yaklaşık süresi (ms) — karaoke hızını belirler */
  ms: number;
}

export const OKUMALAR = {
  tekbir: { arabic: 'اللَّهُ أَكْبَرُ', okunus: 'Allâhü ekber', anlam: 'Allah en büyüktür.', ms: 2500 },
  subhaneke: {
    arabic: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالَى جَدُّكَ وَلَا إِلَهَ غَيْرُكَ',
    okunus: 'Sübhâneke’llâhümme ve bi hamdik, ve tebâreke’smük, ve teâlâ ceddük, ve lâ ilâhe ğayrük.',
    anlam: 'Allah’ım! Seni eksikliklerden uzak tutar, hamdinle överim. Adın mübarektir, şanın yücedir. Senden başka ilah yoktur.',
    ms: 9000,
  },
  euzuBesmele: {
    arabic: 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ ۝ بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ',
    okunus: 'Eûzü billâhi mine’ş-şeytâni’r-racîm. Bismillâhirrahmânirrahîm.',
    anlam: 'Kovulmuş şeytandan Allah’a sığınırım. Rahmân ve Rahîm olan Allah’ın adıyla.',
    ms: 6000,
  },
  besmele: { arabic: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ', okunus: 'Bismillâhirrahmânirrahîm.', anlam: 'Rahmân ve Rahîm olan Allah’ın adıyla.', ms: 3500 },
  fatiha: {
    arabic:
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
    okunus:
      'Elhamdü lillâhi rabbi’l-âlemîn. Errahmâni’r-rahîm. Mâliki yevmi’d-dîn. İyyâke na’büdü ve iyyâke neste’în. İhdine’s-sırâta’l-müstakîm. Sırâta’llezîne en’amte aleyhim, ğayri’l-mağdûbi aleyhim ve le’d-dâllîn. Âmîn.',
    anlam:
      'Hamd, âlemlerin Rabbi Allah’a mahsustur. O Rahmân’dır, Rahîm’dir. Din gününün sahibidir. Yalnız sana kulluk eder, yalnız senden yardım dileriz. Bizi doğru yola ilet; nimet verdiklerinin yoluna; gazaba uğrayanların ve sapanların yoluna değil.',
    ms: 24000,
  },
  ihlas: {
    arabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
    okunus: 'Kul hüvallâhü ehad. Allâhü’s-samed. Lem yelid ve lem yûled. Ve lem yekün lehû küfüven ehad.',
    anlam: 'De ki: O Allah birdir. Allah sameddir (her şey O’na muhtaçtır, O hiçbir şeye muhtaç değildir). Doğurmamış ve doğmamıştır. Hiçbir şey O’na denk değildir.',
    ms: 9000,
  },
  kevser: {
    arabic: 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ ۝ فَصَلِّ لِرَبِّكَ وَانْحَرْ ۝ إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ',
    okunus: 'İnnâ a’taynâke’l-kevser. Fesalli li rabbike venhar. İnne şânieke hüve’l-ebter.',
    anlam: 'Şüphesiz biz sana Kevser’i verdik. Rabbin için namaz kıl ve kurban kes. Asıl soyu kesik olan, sana kin besleyendir.',
    ms: 8000,
  },
  ruku: { arabic: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ', okunus: 'Sübhâne rabbiye’l-azîm', anlam: 'Yüce Rabbimi her türlü eksiklikten tenzih ederim.', tekrar: 3, ms: 7500 },
  kavme: {
    arabic: 'سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ ۝ رَبَّنَا لَكَ الْحَمْدُ',
    okunus: 'Semi’allâhü li men hamideh. Rabbenâ leke’l-hamd.',
    anlam: 'Allah kendisine hamd edeni işitir. Rabbimiz, hamd sana mahsustur.',
    ms: 5000,
  },
  secde: { arabic: 'سُبْحَانَ رَبِّيَ الْأَعْلَى', okunus: 'Sübhâne rabbiye’l-a’lâ', anlam: 'En yüce olan Rabbimi her türlü eksiklikten tenzih ederim.', tekrar: 3, ms: 7500 },
  tahiyyat: {
    arabic:
      'التَّحِيَّاتُ لِلَّهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ ۝ السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ ۝ السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ ۝ أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
    okunus:
      'Ettehiyyâtü lillâhi ve’s-salavâtü ve’t-tayyibât. Esselâmü aleyke eyyühe’n-nebiyyü ve rahmetullâhi ve berakâtüh. Esselâmü aleynâ ve alâ ibâdillâhi’s-sâlihîn. Eşhedü en lâ ilâhe illallâh, ve eşhedü enne Muhammeden abdühû ve rasûlüh.',
    anlam:
      'Bütün dualar, ibadetler ve güzel sözler Allah’a mahsustur. Ey Peygamber! Selam, Allah’ın rahmeti ve bereketi senin üzerine olsun. Selam bizim ve Allah’ın salih kullarının üzerine olsun. Allah’tan başka ilah olmadığına, Muhammed’in O’nun kulu ve elçisi olduğuna şahitlik ederim.',
    ms: 20000,
  },
  salli: {
    arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
    okunus: 'Allâhümme salli alâ Muhammedin ve alâ âli Muhammed. Kemâ salleyte alâ İbrâhîme ve alâ âli İbrâhîm. İnneke hamîdün mecîd.',
    anlam: 'Allah’ım! İbrahim’e ve ailesine rahmet ettiğin gibi Muhammed’e ve ailesine de rahmet et. Şüphesiz sen övülmeye layıksın, şanı yücesin.',
    ms: 12000,
  },
  barik: {
    arabic: 'اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
    okunus: 'Allâhümme bârik alâ Muhammedin ve alâ âli Muhammed. Kemâ bârekte alâ İbrâhîme ve alâ âli İbrâhîm. İnneke hamîdün mecîd.',
    anlam: 'Allah’ım! İbrahim’e ve ailesine bereket verdiğin gibi Muhammed’e ve ailesine de bereket ver. Şüphesiz sen övülmeye layıksın, şanı yücesin.',
    ms: 12000,
  },
  rabbena: {
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ ۝ رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ',
    okunus: 'Rabbenâ âtinâ fi’d-dünyâ haseneten ve fi’l-âhireti haseneten ve kınâ azâbe’n-nâr. Rabbenağfirlî ve li vâlideyye ve li’l-mü’minîne yevme yekûmü’l-hisâb.',
    anlam: 'Rabbimiz! Bize dünyada da ahirette de iyilik ver, bizi ateş azabından koru. Rabbimiz! Hesap gününde beni, anne babamı ve bütün mü’minleri bağışla.',
    ms: 13000,
  },
  selam: { arabic: 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ', okunus: 'Esselâmü aleyküm ve rahmetullâh', anlam: 'Allah’ın selamı ve rahmeti üzerinize olsun.', ms: 3500 },
} satisfies Record<string, Okuma>;

type G = Record<Hoca, string>;

const TARIF = {
  tekbir: {
    erkek: 'Ayakta kıbleye dön. Ellerini, başparmakların kulak yumuşaklarına değecek şekilde kaldır ve “Allâhü ekber” de.',
    kadin: 'Ayakta kıbleye dön. Ellerini omuz hizasına kadar kaldır ve “Allâhü ekber” de.',
  } satisfies G,
  kiyam: {
    erkek: 'Sağ elini sol elinin üzerine koy, göbeğinin altında bağla. Gözlerin secde edeceğin yere baksın.',
    kadin: 'Sağ elini sol elinin üzerine koy, göğsünün üzerinde tut. Gözlerin secde edeceğin yere baksın.',
  } satisfies G,
  ruku: {
    erkek: '“Allâhü ekber” diyerek eğil. Parmaklarını açıp dizlerini kavra; sırtın ve başın düz bir çizgi olsun.',
    kadin: '“Allâhü ekber” diyerek biraz daha az eğil. Ellerini parmakların bitişik şekilde dizlerinin üzerine koy.',
  } satisfies G,
  kavme: {
    erkek: 'Rükûdan doğrul ve bir an dimdik dur. Ellerin yanlarında serbest kalsın.',
    kadin: 'Rükûdan doğrul ve bir an dimdik dur. Ellerin yanlarında serbest kalsın.',
  } satisfies G,
  secde: {
    erkek: '“Allâhü ekber” diyerek secdeye var: önce dizler, sonra eller, sonra burun ve alın yere. Dirseklerin yerden ve yanlarından ayrık olsun.',
    kadin: '“Allâhü ekber” diyerek secdeye var: önce dizler, sonra eller, sonra burun ve alın yere. Kollarını yanlarına yakın tut, karnını uyluklarına yaklaştır; toplu dur.',
  } satisfies G,
  celse: {
    erkek: '“Allâhü ekber” diyerek kalk ve dizlerinin üzerine otur. Bir “Sübhânallah” diyecek kadar dur.',
    kadin: '“Allâhü ekber” diyerek kalk ve otur. Bir “Sübhânallah” diyecek kadar dur.',
  } satisfies G,
  kade: {
    erkek: 'Sol ayağının üzerine otur, sağ ayağını parmakları kıbleye bakacak şekilde dik tut. Ellerini dizlerinin üzerine koy.',
    kadin: 'Ayaklarını sağ tarafa doğru çıkarıp yere otur. Ellerini parmakları bitişik olarak dizlerinin üzerine koy.',
  } satisfies G,
};

export interface FlowStep {
  id: string;
  rekat: number;
  posture: Posture;
  title: string;
  instruction: string;
  okuma?: Okuma;
  /** otomatik modda bu adımda kalınacak süre */
  durationMs: number;
  /** bu adımdan sonra rekat tamamlanıyor mu */
  endsRekat?: boolean;
}

export interface PrayerPlan {
  id: string;
  label: string;
  niyetVakit: string;
  rekat: 2 | 3 | 4;
  hint: string;
}

export const PRAYER_PLANS: PrayerPlan[] = [
  { id: 'aksam', label: 'Akşam Farzı', niyetVakit: 'akşam', rekat: 3, hint: 'Yeni başlayanlar için önerilen ilk adım' },
  { id: 'sabah', label: 'Sabah Farzı', niyetVakit: 'sabah', rekat: 2, hint: 'En kısa farz namaz' },
  { id: 'ogle', label: 'Öğle Farzı', niyetVakit: 'öğle', rekat: 4, hint: '4 rekat' },
  { id: 'ikindi', label: 'İkindi Farzı', niyetVakit: 'ikindi', rekat: 4, hint: '4 rekat' },
  { id: 'yatsi', label: 'Yatsı Farzı', niyetVakit: 'yatsı', rekat: 4, hint: '4 rekat' },
];

function hold(okuma: Okuma): number {
  return okuma.ms + 1500;
}

export function buildFlow(plan: PrayerPlan, hoca: Hoca): FlowStep[] {
  const steps: FlowStep[] = [];
  const add = (s: Omit<FlowStep, 'id' | 'durationMs'> & { durationMs?: number }) =>
    steps.push({ ...s, id: `${s.rekat}-${steps.length}`, durationMs: s.durationMs ?? (s.okuma ? hold(s.okuma) : 5000) });

  add({
    rekat: 1, posture: 'niyet', title: 'Niyet',
    instruction: `Kalbinden geçir: “Niyet ettim Allah rızası için bugünkü ${plan.niyetVakit} namazının farzını kılmaya.” Niyet kalple yapılır; dille söylemek zorunlu değildir.`,
    durationMs: 7000,
  });

  for (let r = 1; r <= plan.rekat; r++) {
    if (r === 1) {
      add({ rekat: r, posture: 'kiyam', title: 'İftitah Tekbiri', instruction: TARIF.tekbir[hoca], okuma: OKUMALAR.tekbir });
      add({ rekat: r, posture: 'kiyam', title: 'Sübhâneke', instruction: TARIF.kiyam[hoca], okuma: OKUMALAR.subhaneke });
      add({ rekat: r, posture: 'kiyam', title: 'Eûzü – Besmele', instruction: 'İçinden (sessizce) oku.', okuma: OKUMALAR.euzuBesmele });
    } else {
      add({ rekat: r, posture: 'kiyam', title: `${r}. Rekata Kalk`, instruction: `“Allâhü ekber” diyerek ayağa kalk. ${TARIF.kiyam[hoca]}`, okuma: OKUMALAR.besmele });
    }
    add({ rekat: r, posture: 'kiyam', title: 'Fâtiha', instruction: 'Fâtiha’yı oku. Bitirince içinden “Âmîn” de.', okuma: OKUMALAR.fatiha });
    // Farzların ilk iki rekatında zamm-ı sûre okunur
    if (r <= 2) {
      add({
        rekat: r, posture: 'kiyam', title: r === 1 ? 'Kısa Sûre: İhlâs' : 'Kısa Sûre: Kevser',
        instruction: 'Fâtiha’dan sonra kısa bir sûre oku.', okuma: r === 1 ? OKUMALAR.ihlas : OKUMALAR.kevser,
      });
    }
    add({ rekat: r, posture: 'ruku', title: 'Rükû', instruction: TARIF.ruku[hoca], okuma: OKUMALAR.ruku });
    add({ rekat: r, posture: 'kavme', title: 'Doğrulma (Kavme)', instruction: TARIF.kavme[hoca], okuma: OKUMALAR.kavme });
    add({ rekat: r, posture: 'secde', title: '1. Secde', instruction: TARIF.secde[hoca], okuma: OKUMALAR.secde });
    add({ rekat: r, posture: 'celse', title: 'Celse (Kısa Oturuş)', instruction: TARIF.celse[hoca], durationMs: 3500 });
    const lastRekat = r === plan.rekat;
    const firstSitting = r === 2 && !lastRekat;
    add({
      rekat: r, posture: 'secde', title: '2. Secde',
      instruction: '“Allâhü ekber” diyerek tekrar secdeye var.', okuma: OKUMALAR.secde,
      endsRekat: !firstSitting && !lastRekat,
    });

    if (firstSitting) {
      add({
        rekat: r, posture: 'kade', title: 'İlk Oturuş (Ka’de-i Ûlâ)',
        instruction: `${TARIF.kade[hoca]} Sadece “Ettehiyyâtü”yü oku, sonra kalk.`, okuma: OKUMALAR.tahiyyat, endsRekat: true,
      });
    }
    if (lastRekat) {
      add({ rekat: r, posture: 'kade', title: 'Son Oturuş: Ettehiyyâtü', instruction: TARIF.kade[hoca], okuma: OKUMALAR.tahiyyat });
      add({ rekat: r, posture: 'kade', title: 'Allâhümme Salli', instruction: 'Oturmaya devam et.', okuma: OKUMALAR.salli });
      add({ rekat: r, posture: 'kade', title: 'Allâhümme Bârik', instruction: 'Oturmaya devam et.', okuma: OKUMALAR.barik });
      add({ rekat: r, posture: 'kade', title: 'Rabbenâ Duaları', instruction: 'Oturmaya devam et.', okuma: OKUMALAR.rabbena });
      add({ rekat: r, posture: 'selam', title: 'Sağa Selam', instruction: 'Başını sağ omzuna doğru çevir ve selam ver.', okuma: OKUMALAR.selam });
      add({ rekat: r, posture: 'selam', title: 'Sola Selam', instruction: 'Başını sol omzuna doğru çevir ve selam ver. Namazın tamamlandı. 🤍', okuma: OKUMALAR.selam, endsRekat: true });
    }
  }
  return steps;
}
