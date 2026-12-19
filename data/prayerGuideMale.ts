import type { AudioSource } from 'expo-audio';
import { holdDuration, OKUMALAR, type FlowStep, type PrayerPlan } from './namaz';

/**
 * Erkekler için Hanefî fıkhına / Diyanet uygulamasına uygun "Benimle Kıl" veri ve ses yapısı:
 * - Farz namazlardan önce kamet getirilir.
 * - İftitah tekbirinde eller kulak yumuşağı hizasına kaldırılır.
 * - Kıyamda sağ el sol elin üzerine konularak göbek altında bağlanır.
 * - Rükûda sırt düz tutulur, parmaklar açık şekilde dizler kavranır, kollar yanlardan açıktır.
 * - Secdede dirsekler yerden ve yanlardan ayrık tutulur.
 * - Ka'dede sol ayak üzerine oturulur, sağ ayak parmakları kıbleye doğru dik tutulur.
 * - Ses dosyaları klasörü: assets/audio/namaz/erkek/
 */
const MALE_AUDIO_DIR = 'assets/audio/namaz/erkek';

const MALE_AUDIO_SOURCES: Record<string, AudioSource | null> = {
  kamet: require('../assets/audio/namaz/erkek/kamet.mp3') as AudioSource,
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

const MALE_TARIF = {
  kamet:
    'Erkekler farz namaza başlamadan önce kamet getirir. Kıbleye dönerek ayakta kamet oku.',
  tekbir:
    'Ayakta kıbleye dön. Ellerini, başparmakların kulak yumuşaklarına değecek şekilde kaldır ve “Allâhü ekber” de.',
  kiyam:
    'Sağ elini sol elinin üzerine koyup baş ve serçe parmaklarınla bileğini kavrayarak göbeğinin altında bağla. Gözlerin secde edeceğin yere baksın.',
  ruku:
    '“Allâhü ekber” diyerek eğil. Parmaklarını açıp dizlerini kavra; kolların yanlarından açık, sırtın ve başın düz bir çizgi olsun.',
  kavme:
    'Rükûdan doğrul ve bir an dimdik dur. Ellerin yanlarında serbest kalsın.',
  secde:
    '“Allâhü ekber” diyerek secdeye var: önce dizler, sonra eller, sonra burun ve alın yere. Kolların ve dirseklerin yerden ve yanlarından ayrık olsun.',
  celse:
    '“Allâhü ekber” diyerek kalk; sol ayağının üzerine otur, sağ ayağını dik tut. Bir “Sübhânallah” diyecek kadar dur.',
  kade:
    'Sol ayağının üzerine otur, sağ ayağını parmakları kıbleye bakacak şekilde dik tut. Ellerini dizlerinin üzerine koy.',
};

export function buildMalePrayerFlow(plan: PrayerPlan): FlowStep[] {
  const steps: FlowStep[] = [];
  const add = (
    audioKey: keyof typeof MALE_AUDIO_SOURCES,
    s: Omit<FlowStep, 'id' | 'durationMs' | 'audioPath' | 'audioSource'> & { durationMs?: number },
  ) =>
    steps.push({
      ...s,
      id: `erkek-${s.rekat}-${steps.length}`,
      audioPath: `${MALE_AUDIO_DIR}/${audioKey}.mp3`,
      audioSource: MALE_AUDIO_SOURCES[audioKey] ?? null,
      durationMs: s.durationMs ?? (s.okuma ? holdDuration(s.okuma) : 5000),
    });

  add('kamet', {
    rekat: 1,
    posture: 'niyet',
    title: 'Kamet (Erkek)',
    instruction: MALE_TARIF.kamet,
    okuma: OKUMALAR.kamet,
  });

  add('niyet', {
    rekat: 1,
    posture: 'niyet',
    title: 'Niyet',
    instruction: `Kalbinden geçir: “Niyet ettim Allah rızası için bugünkü ${plan.niyetVakit} namazının farzını kılmaya.” Niyet kalple yapılır.`,
    durationMs: 7000,
  });

  for (let r = 1; r <= plan.rekat; r++) {
    if (r === 1) {
      add('tekbir', { rekat: r, posture: 'kiyam', title: 'İftitah Tekbiri', instruction: MALE_TARIF.tekbir, okuma: OKUMALAR.tekbir });
      add('subhaneke', { rekat: r, posture: 'kiyam', title: 'Sübhâneke', instruction: MALE_TARIF.kiyam, okuma: OKUMALAR.subhaneke });
      add('euzu_besmele', { rekat: r, posture: 'kiyam', title: 'Eûzü – Besmele', instruction: 'İçinden (sessizce) oku.', okuma: OKUMALAR.euzuBesmele });
    } else {
      add('besmele', {
        rekat: r,
        posture: 'kiyam',
        title: `${r}. Rekata Kalk`,
        instruction: `“Allâhü ekber” diyerek ayağa kalk. ${MALE_TARIF.kiyam}`,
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

    add('ruku', { rekat: r, posture: 'ruku', title: 'Rükû', instruction: MALE_TARIF.ruku, okuma: OKUMALAR.ruku });
    add('kavme', { rekat: r, posture: 'kavme', title: 'Doğrulma (Kavme)', instruction: MALE_TARIF.kavme, okuma: OKUMALAR.kavme });
    add('secde', { rekat: r, posture: 'secde', title: '1. Secde', instruction: MALE_TARIF.secde, okuma: OKUMALAR.secde });
    add('celse', { rekat: r, posture: 'celse', title: 'Celse (Kısa Oturuş)', instruction: MALE_TARIF.celse, durationMs: 3500 });

    const lastRekat = r === plan.rekat;
    const firstSitting = r === 2 && !lastRekat;

    add('secde', {
      rekat: r,
      posture: 'secde',
      title: '2. Secde',
      instruction: '“Allâhü ekber” diyerek tekrar secdeye var. Dirseklerini yerden ve yanlarından ayrı tut.',
      okuma: OKUMALAR.secde,
      endsRekat: !firstSitting && !lastRekat,
    });

    if (firstSitting) {
      add('tahiyyat', {
        rekat: r,
        posture: 'kade',
        title: 'İlk Oturuş (Ka’de-i Ûlâ)',
        instruction: `${MALE_TARIF.kade} Sadece “Ettehiyyâtü”yü oku, sonra kalk.`,
        okuma: OKUMALAR.tahiyyat,
        endsRekat: true,
      });
    }

    if (lastRekat) {
      add('tahiyyat', { rekat: r, posture: 'kade', title: 'Son Oturuş: Ettehiyyâtü', instruction: MALE_TARIF.kade, okuma: OKUMALAR.tahiyyat });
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
