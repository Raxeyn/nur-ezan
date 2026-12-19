import type { AudioSource } from 'expo-audio';
import { holdDuration, OKUMALAR, type FlowStep, type PrayerPlan } from './namaz';

/**
 * Kadınlar için Hanefî fıkhına uygun "Benimle Kıl" veri ve ses yapısı:
 * - Kadınlar farz namazlarda kamet getirmez.
 * - İftitah tekbirinde eller omuz hizasına kaldırılır.
 * - Kıyamda sağ el sol elin üzerine konularak göğüs üstünde tutulur.
 * - Rükûda biraz daha az eğilinir, eller parmaklar bitişik olarak dizlerin üzerine konur, kollar yanlara bitişik olur.
 * - Secdede kollar yanlara yakın, karın uyluklara yakın olacak şekilde toplu durulur.
 * - Ka'dede ayaklar sağ tarafa çıkarılıp yere oturulur (teverrük).
 * - Ses dosyaları klasörü: assets/audio/namaz/kadin/
 */
const FEMALE_AUDIO_DIR = 'assets/audio/namaz/kadin';

const FEMALE_AUDIO_SOURCES: Record<string, AudioSource | null> = {
  niyet: null,
  tekbir: null,
  subhaneke: require('../assets/audio/namaz/ortak/subhaneke.mp3') as AudioSource,
  euzu_besmele: require('../assets/audio/namaz/ortak/besmele.mp3') as AudioSource,
  besmele: require('../assets/audio/namaz/ortak/besmele.mp3') as AudioSource,
  fatiha: require('../assets/audio/namaz/ortak/fatiha.mp3') as AudioSource,
  ihlas: require('../assets/audio/namaz/ortak/ihlas.mp3') as AudioSource,
  kevser: require('../assets/audio/namaz/ortak/kevser.mp3') as AudioSource,
  ruku: require('../assets/audio/namaz/ortak/ruku.mp3') as AudioSource,
  kavme: require('../assets/audio/namaz/ortak/kavme.mp3') as AudioSource,
  secde: require('../assets/audio/namaz/ortak/secde.mp3') as AudioSource,
  celse: null,
  tahiyyat: require('../assets/audio/namaz/ortak/tahiyyat.mp3') as AudioSource,
  salli: require('../assets/audio/namaz/ortak/salli.mp3') as AudioSource,
  barik: require('../assets/audio/namaz/ortak/barik.mp3') as AudioSource,
  rabbena: require('../assets/audio/dualar/huzur-4.mp3') as AudioSource,
  selam: null,
};

const FEMALE_TARIF = {
  niyet:
    'Hanefî fıkhına göre kadınlar kamet getirmez; doğrudan niyet ile namaza başlar.',
  tekbir:
    'Ayakta kıbleye dön. Ellerini omuz hizasına kadar kaldır ve “Allâhü ekber” de.',
  kiyam:
    'Sağ elini sol elinin üzerine koyarak göğsünün üzerinde tut. Gözlerin secde edeceğin yere baksın.',
  ruku:
    '“Allâhü ekber” diyerek biraz daha az eğil. Parmaklarını birleştirip ellerini dizlerinin üzerine koy; kollarını yanlarına yakın tut.',
  kavme:
    'Rükûdan doğrul ve bir an dimdik dur. Ellerin yanlarında serbest kalsın.',
  secde:
    '“Allâhü ekber” diyerek secdeye var: önce dizler, sonra eller, sonra burun ve alın yere. Kollarını yanlarına yakın, karnını uyluklarına yakın tutarak toplu dur.',
  celse:
    '“Allâhü ekber” diyerek kalk ve ayaklarını sağ tarafa çıkarıp otur. Bir “Sübhânallah” diyecek kadar dur.',
  kade:
    'Ayaklarını sağ tarafa doğru çıkarıp yere otur. Ellerini parmaklar bitişik olarak dizlerinin üzerine koy.',
};

export function buildFemalePrayerFlow(plan: PrayerPlan): FlowStep[] {
  const steps: FlowStep[] = [];
  const add = (
    audioKey: keyof typeof FEMALE_AUDIO_SOURCES,
    s: Omit<FlowStep, 'id' | 'durationMs' | 'audioPath' | 'audioSource'> & { durationMs?: number },
  ) =>
    steps.push({
      ...s,
      id: `kadin-${s.rekat}-${steps.length}`,
      audioPath: `${FEMALE_AUDIO_DIR}/${audioKey}.mp3`,
      audioSource: FEMALE_AUDIO_SOURCES[audioKey] ?? null,
      durationMs: s.durationMs ?? (s.okuma ? holdDuration(s.okuma) : 5000),
    });

  add('niyet', {
    rekat: 1,
    posture: 'niyet',
    title: 'Niyet (Kamet Yok)',
    instruction: `${FEMALE_TARIF.niyet} Kalbinden geçir: “Niyet ettim Allah rızası için bugünkü ${plan.niyetVakit} namazının farzını kılmaya.”`,
    durationMs: 7000,
  });

  for (let r = 1; r <= plan.rekat; r++) {
    if (r === 1) {
      add('tekbir', { rekat: r, posture: 'kiyam', title: 'İftitah Tekbiri', instruction: FEMALE_TARIF.tekbir, okuma: OKUMALAR.tekbir });
      add('subhaneke', { rekat: r, posture: 'kiyam', title: 'Sübhâneke', instruction: FEMALE_TARIF.kiyam, okuma: OKUMALAR.subhaneke });
      add('euzu_besmele', { rekat: r, posture: 'kiyam', title: 'Eûzü – Besmele', instruction: 'İçinden (sessizce) oku.', okuma: OKUMALAR.euzuBesmele });
    } else {
      add('besmele', {
        rekat: r,
        posture: 'kiyam',
        title: `${r}. Rekata Kalk`,
        instruction: `“Allâhü ekber” diyerek ayağa kalk. ${FEMALE_TARIF.kiyam}`,
        okuma: OKUMALAR.besmele,
      });
    }

    add('fatiha', { rekat: r, posture: 'kiyam', title: 'Fâtiha', instruction: 'Fâtiha’yı oku. Bitirince içinden “Âmîn” de.', okuma: OKUMALAR.fatiha });

    if (r <= 2) {
      add(r === 1 ? 'ihlas' : 'kevser', {
        rekat: r,
        posture: 'kiyam',
        title: r === 1 ? 'Kısa Sûre: İhlâs' : 'Kısa Sûre: Kevser',
        instruction: 'Fâtiha’dan sonra kısa bir sûre oku.',
        okuma: r === 1 ? OKUMALAR.ihlas : OKUMALAR.kevser,
      });
    }

    add('ruku', { rekat: r, posture: 'ruku', title: 'Rükû', instruction: FEMALE_TARIF.ruku, okuma: OKUMALAR.ruku });
    add('kavme', { rekat: r, posture: 'kavme', title: 'Doğrulma (Kavme)', instruction: FEMALE_TARIF.kavme, okuma: OKUMALAR.kavme });
    add('secde', { rekat: r, posture: 'secde', title: '1. Secde', instruction: FEMALE_TARIF.secde, okuma: OKUMALAR.secde });
    add('celse', { rekat: r, posture: 'celse', title: 'Celse (Kısa Oturuş)', instruction: FEMALE_TARIF.celse, durationMs: 3500 });

    const lastRekat = r === plan.rekat;
    const firstSitting = r === 2 && !lastRekat;

    add('secde', {
      rekat: r,
      posture: 'secde',
      title: '2. Secde',
      instruction: '“Allâhü ekber” diyerek tekrar secdeye var. Kollarını yanlarına yakın tutarak toplu dur.',
      okuma: OKUMALAR.secde,
      endsRekat: !firstSitting && !lastRekat,
    });

    if (firstSitting) {
      add('tahiyyat', {
        rekat: r,
        posture: 'kade',
        title: 'İlk Oturuş (Ka’de-i Ûlâ)',
        instruction: `${FEMALE_TARIF.kade} Sadece “Ettehiyyâtü”yü oku, sonra kalk.`,
        okuma: OKUMALAR.tahiyyat,
        endsRekat: true,
      });
    }

    if (lastRekat) {
      add('tahiyyat', { rekat: r, posture: 'kade', title: 'Son Oturuş: Ettehiyyâtü', instruction: FEMALE_TARIF.kade, okuma: OKUMALAR.tahiyyat });
      add('salli', { rekat: r, posture: 'kade', title: 'Allâhümme Salli', instruction: 'Oturmaya devam et.', okuma: OKUMALAR.salli });
      add('barik', { rekat: r, posture: 'kade', title: 'Allâhümme Bârik', instruction: 'Oturmaya devam et.', okuma: OKUMALAR.barik });
      add('rabbena', { rekat: r, posture: 'kade', title: 'Rabbenâ Duaları', instruction: 'Oturmaya devam et.', okuma: OKUMALAR.rabbena });
      add('selam', { rekat: r, posture: 'selam', title: 'Sağa Selam', instruction: 'Başını sağ omzuna doğru çevir ve selam ver.', okuma: OKUMALAR.selam });
      add('selam', {
        rekat: r,
        posture: 'selam',
        title: 'Sola Selam',
        instruction: 'Başını sol omzuna doğru çevir ve selam ver. Namazın tamamlandı. 🤍',
        okuma: OKUMALAR.selam,
        endsRekat: true,
      });
    }
  }

  return steps;
}
