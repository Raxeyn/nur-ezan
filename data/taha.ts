import type { PrayerKey } from '@/constants/prayers';

/** Tâhâ sûresi (20). Uygulama adını buradan alır. */
export const TAHA = 20;

export interface TahaStop {
  key: PrayerKey;
  title: string;
  /** Ayetin sûredeki yeri; ayetin yerine geçen bir meal değildir */
  context: string;
  ayahs: number[];
}

/** Günün altı vaktine Tâhâ sûresinden birer durak. */
export const TAHA_STOPS: TahaStop[] = [
  { key: 'imsak', title: 'Günün tesbih vakitleri', context: 'Ayet, güneş doğmadan ve batmadan önce, gecenin bir bölümünde ve gündüzün uçlarında tesbihi anar.', ayahs: [130] },
  { key: 'gunes', title: 'Güne başlarken dua', context: 'Hz. Mûsâ’nın, Firavun’a gitmesi emredilince ettiği dua.', ayahs: [25, 26, 27, 28] },
  { key: 'ogle', title: 'Namazın sebebi', context: 'Hz. Mûsâ’ya Tuvâ vadisinde bildirilen buyruk.', ayahs: [14] },
  { key: 'ikindi', title: 'İlim isteği', context: 'Ayet, ilmin artmasını isteyen kısa bir duayla biter.', ayahs: [114] },
  { key: 'aksam', title: 'Evde namaz', context: 'Ayet, aileye namazı emretmekten ve bunda sabırlı olmaktan söz eder.', ayahs: [132] },
  { key: 'yatsi', title: 'Korkmayın', context: 'Allah’ın, Firavun’a gönderirken Hz. Mûsâ ile Hz. Hârûn’a sözü.', ayahs: [46] },
];

export const tahaStop = (key: PrayerKey | undefined): TahaStop => TAHA_STOPS.find((s) => s.key === key) ?? TAHA_STOPS[TAHA_STOPS.length - 1];
export const ayahRange = (s: TahaStop): string => (s.ayahs.length > 1 ? `${s.ayahs[0]}–${s.ayahs[s.ayahs.length - 1]}` : String(s.ayahs[0]));
