import type { ImageSourcePropType } from 'react-native';

/**
 * Namaz abdesti ve gusül: adımlar, Diyanet İşleri Başkanlığı'nın "Fetvalar" kitabı ve Din İşleri Yüksek Kurulu
 * cevaplarındaki sıraya göredir (Hanefî mezhebi esas alınır, ayrılan yerler ayrıca belirtilir).
 * Çizimler: scripts/abdest-art.py
 */
export type Hukum = 'farz' | 'sunnet';

export interface AbdestStep {
  id: string;
  title: string;
  image: ImageSourcePropType;
  /** Aynı adımın dönen animasyonu */
  anim: ImageSourcePropType;
  text: string;
  hukum: Hukum;
  /** "3 kez" gibi */
  count?: string;
  note?: string;
}

export interface AbdestGuide {
  id: 'abdest' | 'gusul';
  label: string;
  intro: string;
  steps: AbdestStep[];
  farz: string[];
  when: { title: string; items: string[] };
  notes: string[];
}

const IMG = {
  niyet: require('../assets/images/abdest/niyet.webp'),
  eller: require('../assets/images/abdest/eller.webp'),
  agiz: require('../assets/images/abdest/agiz.webp'),
  burun: require('../assets/images/abdest/burun.webp'),
  yuz: require('../assets/images/abdest/yuz.webp'),
  sagkol: require('../assets/images/abdest/sagkol.webp'),
  solkol: require('../assets/images/abdest/solkol.webp'),
  bas: require('../assets/images/abdest/bas.webp'),
  kulak: require('../assets/images/abdest/kulak.webp'),
  boyun: require('../assets/images/abdest/boyun.webp'),
  sagayak: require('../assets/images/abdest/sagayak.webp'),
  solayak: require('../assets/images/abdest/solayak.webp'),
  temizlik: require('../assets/images/abdest/temizlik.webp'),
  gusulBas: require('../assets/images/abdest/gusul_bas.webp'),
  gusulSag: require('../assets/images/abdest/gusul_sag.webp'),
  gusulSol: require('../assets/images/abdest/gusul_sol.webp'),
  gusulTum: require('../assets/images/abdest/gusul_tum.webp'),
  gusulAyak: require('../assets/images/abdest/gusul_ayak.webp'),
} satisfies Record<string, ImageSourcePropType>;

const ANIM = {
  niyet: require('../assets/images/abdest/hareketli/niyet.webp'),
  eller: require('../assets/images/abdest/hareketli/eller.webp'),
  agiz: require('../assets/images/abdest/hareketli/agiz.webp'),
  burun: require('../assets/images/abdest/hareketli/burun.webp'),
  yuz: require('../assets/images/abdest/hareketli/yuz.webp'),
  sagkol: require('../assets/images/abdest/hareketli/sagkol.webp'),
  solkol: require('../assets/images/abdest/hareketli/solkol.webp'),
  bas: require('../assets/images/abdest/hareketli/bas.webp'),
  kulak: require('../assets/images/abdest/hareketli/kulak.webp'),
  boyun: require('../assets/images/abdest/hareketli/boyun.webp'),
  sagayak: require('../assets/images/abdest/hareketli/sagayak.webp'),
  solayak: require('../assets/images/abdest/hareketli/solayak.webp'),
  temizlik: require('../assets/images/abdest/hareketli/temizlik.webp'),
  gusulBas: require('../assets/images/abdest/hareketli/gusul_bas.webp'),
  gusulSag: require('../assets/images/abdest/hareketli/gusul_sag.webp'),
  gusulSol: require('../assets/images/abdest/hareketli/gusul_sol.webp'),
  gusulTum: require('../assets/images/abdest/hareketli/gusul_tum.webp'),
  gusulAyak: require('../assets/images/abdest/hareketli/gusul_ayak.webp'),
} satisfies Record<keyof typeof IMG, ImageSourcePropType>;

export const ABDEST: AbdestGuide = {
  id: 'abdest',
  label: 'Namaz abdesti',
  intro: 'Kollarını dirseklerinin üstüne kadar sıva, sonra adımları sırayla yap.',
  steps: [
    { id: 'niyet', title: 'Niyet ve besmele', image: IMG.niyet, anim: ANIM.niyet, hukum: 'sunnet', text: '“Niyet ettim Allah rızası için abdest almaya” diye niyet et ve besmele çek.', note: 'Şâfiî, Mâlikî ve Hanbelî mezheplerinde niyet farzdır.' },
    { id: 'eller', title: 'Ellerini yıka', image: IMG.eller, anim: ANIM.eller, hukum: 'sunnet', count: '3 kez', text: 'Ellerini bileklere kadar, parmak aralarını da ovarak yıka.', note: 'Yüzüğün varsa oynat, altı da ıslansın.' },
    { id: 'agiz', title: 'Ağzına su ver', image: IMG.agiz, anim: ANIM.agiz, hukum: 'sunnet', count: '3 kez', text: 'Sağ avucunla ağzına su al, iyice çalkala ve boşalt. Her defasında yeni su al.' },
    { id: 'burun', title: 'Burnuna su ver', image: IMG.burun, anim: ANIM.burun, hukum: 'sunnet', count: '3 kez', text: 'Sağ avucunla burnuna su çek, sol elinle temizle.' },
    { id: 'yuz', title: 'Yüzünü yıka', image: IMG.yuz, anim: ANIM.yuz, hukum: 'farz', count: '3 kez', text: 'Alnındaki saç bitiminden çenenin altına, bir kulağından öbürüne kadar bütün yüzünü yıka.' },
    { id: 'sagkol', title: 'Sağ kolunu yıka', image: IMG.sagkol, anim: ANIM.sagkol, hukum: 'farz', count: '3 kez', text: 'Sağ kolunu dirseğinle birlikte yıka. Sol elinle ovarak kuru yer bırakma.' },
    { id: 'solkol', title: 'Sol kolunu yıka', image: IMG.solkol, anim: ANIM.solkol, hukum: 'farz', count: '3 kez', text: 'Sol kolunu da dirseğinle birlikte aynı şekilde yıka.' },
    { id: 'bas', title: 'Başını mesh et', image: IMG.bas, anim: ANIM.bas, hukum: 'farz', count: '1 kez', text: 'Elini yeni suyla ıslat ve başının üstüne sür. Başın dörtte biri yeterlidir, tamamını mesh etmek sünnettir.', note: 'Mâlikî mezhebinde başın tamamını mesh etmek farzdır.' },
    { id: 'kulak', title: 'Kulaklarını mesh et', image: IMG.kulak, anim: ANIM.kulak, hukum: 'sunnet', count: '1 kez', text: 'Islak parmağınla kulaklarının içini, başparmağınla arkasını mesh et.' },
    { id: 'boyun', title: 'Boynunu mesh et', image: IMG.boyun, anim: ANIM.boyun, hukum: 'sunnet', count: '1 kez', text: 'Ellerinin arkasıyla ensene doğru boynunu mesh et.' },
    { id: 'sagayak', title: 'Sağ ayağını yıka', image: IMG.sagayak, anim: ANIM.sagayak, hukum: 'farz', count: '3 kez', text: 'Parmak uçlarından başla, topuk ve bilek kemikleriyle birlikte yıka. Parmak aralarını ihmal etme.' },
    { id: 'solayak', title: 'Sol ayağını yıka', image: IMG.solayak, anim: ANIM.solayak, hukum: 'farz', count: '3 kez', text: 'Sol ayağını da aynı şekilde yıka. Abdestin tamam.' },
  ],
  farz: ['Yüzü yıkamak', 'Kolları dirseklerle birlikte yıkamak', 'Başın dörtte birini mesh etmek', 'Ayakları topuklarla birlikte yıkamak'],
  when: { title: 'Abdesti bozan durumlar', items: ['Tuvalet ihtiyacını gidermek, yellenmek', 'Vücuttan kan veya irin akması (Şâfiî mezhebinde bozmaz)', 'Ağız dolusu kusmak', 'Yatarak veya bir yere yaslanarak uyumak, bayılmak', 'Namazda sesli gülmek'] },
  notes: ['Oje gibi suyun cilde ulaşmasını engelleyen şeyler önce temizlenir.', 'Erkek ve kadın için abdestin alınışı aynıdır.'],
};

export const GUSUL: AbdestGuide = {
  id: 'gusul',
  label: 'Gusül',
  intro: 'Gusül, bütün bedeni kuru yer kalmayacak şekilde yıkamaktır. Boy abdesti de denir.',
  steps: [
    { id: 'niyet', title: 'Niyet ve besmele', image: IMG.niyet, anim: ANIM.niyet, hukum: 'sunnet', text: '“Niyet ettim Allah rızası için gusül abdesti almaya” diye niyet et ve besmele çek.', note: 'Şâfiî, Mâlikî ve Hanbelî mezheplerinde niyet farzdır.' },
    { id: 'eller', title: 'Ellerini yıka', image: IMG.eller, anim: ANIM.eller, hukum: 'sunnet', count: '3 kez', text: 'Ellerini bileklere kadar yıka.' },
    { id: 'temizlik', title: 'Ön temizlik', image: IMG.temizlik, anim: ANIM.temizlik, hukum: 'sunnet', text: 'Mahrem yerlerini ve bedeninde kir varsa orayı temizle.' },
    { id: 'agiz', title: 'Ağzını çalkala', image: IMG.agiz, anim: ANIM.agiz, hukum: 'farz', count: '3 kez', text: 'Sağ elinle ağzına bolca su al, boğazına kadar iyice çalkala.', note: 'Bir kez yapmak farz, üçe tamamlamak sünnettir. Oruçluysan suyu yutmamaya dikkat et.' },
    { id: 'burun', title: 'Burnuna su çek', image: IMG.burun, anim: ANIM.burun, hukum: 'farz', count: '3 kez', text: 'Burnuna su çek ve sol elinle temizle.', note: 'Bir kez yapmak farz, üçe tamamlamak sünnettir.' },
    { id: 'abdest', title: 'Abdestini tamamla', image: IMG.sagkol, anim: ANIM.sagkol, hukum: 'sunnet', text: 'Namaz abdesti alır gibi yüzünü ve kollarını yıka, başını mesh et. Bastığın yerde su birikiyorsa ayaklarını sona bırak.' },
    { id: 'bas', title: 'Başına su dök', image: IMG.gusulBas, anim: ANIM.gusulBas, hukum: 'farz', count: '3 kez', text: 'Başından aşağı su dök, saç diplerine kadar ulaştır.' },
    { id: 'sag', title: 'Sağ omzuna su dök', image: IMG.gusulSag, anim: ANIM.gusulSag, hukum: 'farz', count: '3 kez', text: 'Sağ omzundan aşağı su dök, bedeninin sağ tarafını ovarak yıka.' },
    { id: 'sol', title: 'Sol omzuna su dök', image: IMG.gusulSol, anim: ANIM.gusulSol, hukum: 'farz', count: '3 kez', text: 'Sol omzundan aşağı su dök, sol tarafını ovarak yıka.' },
    { id: 'tum', title: 'Kuru yer bırakma', image: IMG.gusulTum, anim: ANIM.gusulTum, hukum: 'farz', text: 'Bütün bedenini yıka. Kulak kıvrımları, göbek, koltuk altı ve parmak araları da ıslansın.' },
    { id: 'ayak', title: 'Ayaklarını yıka', image: IMG.gusulAyak, anim: ANIM.gusulAyak, hukum: 'sunnet', text: 'Bastığın yerde su biriktiyse en son ayaklarını yıka. Guslün tamam.' },
  ],
  farz: ['Ağza su alıp çalkalamak', 'Burna su çekmek', 'Bütün bedeni kuru yer kalmadan yıkamak'],
  when: { title: 'Ne zaman gerekir?', items: ['Cünüplük hâlinde', 'Kadınlarda âdet (hayız) bitince', 'Doğumdan sonraki lohusalık (nifas) bitince'] },
  notes: ['Baştan ve omuzlardan başlama sırası sünnettir, asıl olan bütün bedenin ıslanmasıdır.', 'Gusül alan kişi, abdestini bozan bir şey olmadıkça ayrıca abdest almadan namaz kılabilir.', 'Şâfiî mezhebinde guslün farzları niyet etmek ve bütün bedeni yıkamaktır.'],
};

export const ABDEST_GUIDES = [ABDEST, GUSUL];
