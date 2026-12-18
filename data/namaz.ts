import type { AudioSource } from 'expo-audio';
import { buildFemalePrayerFlow } from './prayerGuideFemale';
import { buildMalePrayerFlow } from './prayerGuideMale';

/**
 * "Benimle Kıl" rehberinin ortak tipleri, okumaları ve yönlendiricisi (Hanefî mezhebi / Diyanet).
 * Erkek ve kadın kılışları ayrı dosyalarda tutulur:
 *  - data/prayerGuideMale.ts   (assets/audio/namaz/erkek/)
 *  - data/prayerGuideFemale.ts (assets/audio/namaz/kadin/)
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
  kamet: {
    arabic:
      'اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ ۝ أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ (٢) ۝ أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ (٢) ۝ حَيَّ عَلَى الصَّلَاةِ (٢) ۝ حَيَّ عَلَى الْفَلَاحِ (٢) ۝ قَدْ قَامَتِ الصَّلَاةُ (٢) ۝ اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ ۝ لَا إِلَهَ إِلَّا اللَّهُ',
    okunus:
      'Allâhü ekber (4x). Eşhedü en lâ ilâhe illallâh (2x). Eşhedü enne Muhammeden rasûlullâh (2x). Hayye ale’s-salâh (2x). Hayye ale’l-felâh (2x). Kad kâmeti’s-salâh (2x). Allâhü ekber, Allâhü ekber. Lâ ilâhe illallâh.',
    anlam:
      'Allah en büyüktür. Allah’tan başka ilah olmadığına, Muhammed’in Allah’ın elçisi olduğuna şahitlik ederim. Haydi namaza, haydi kurtuluşa. Namaz başladı. Allah en büyüktür. Allah’tan başka ilah yoktur.',
    ms: 18000,
  },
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

export interface FlowStep {
  id: string;
  rekat: number;
  posture: Posture;
  title: string;
  instruction: string;
  okuma?: Okuma;
  /** İlgili gerçek MP3 dosyasının klasör yolu */
  audioPath: string;
  /** Gerçek MP3 eklendiğinde require(...) ile bağlanır; yoksa null ("Ses dosyası bekleniyor") */
  audioSource: AudioSource | null;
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

export function holdDuration(okuma: Okuma): number {
  return okuma.ms + 1500;
}

export function buildFlow(plan: PrayerPlan, hoca: Hoca): FlowStep[] {
  return hoca === 'erkek' ? buildMalePrayerFlow(plan) : buildFemalePrayerFlow(plan);
}
