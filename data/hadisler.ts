export interface Hadis {
  arabic: string;
  meaning: string;
  ref: string;
}

/**
 * Günün hadisi havuzu. Arapça metin ve numaralar Sahîh-i Buhârî ile karşılaştırılarak doğrulanmıştır
 * (uluslararası numaralandırma). Yeni hadis eklerken metni ve numarayı kaynaktan kontrol edin.
 */
export const HADISLER: Hadis[] = [
  { arabic: 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى', meaning: 'Ameller niyetlere göredir; herkes için ancak niyet ettiği şey vardır.', ref: 'Buhârî, 1' },
  { arabic: 'الْمُسْلِمُ مَنْ سَلِمَ الْمُسْلِمُونَ مِنْ لِسَانِهِ وَيَدِهِ', meaning: 'Müslüman, dilinden ve elinden Müslümanların güvende olduğu kimsedir.', ref: 'Buhârî, 10' },
  { arabic: 'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ', meaning: 'Sizden biri, kendisi için sevdiğini kardeşi için de sevmedikçe (gerçek anlamda) iman etmiş olmaz.', ref: 'Buhârî, 13' },
  { arabic: 'يَسِّرُوا وَلَا تُعَسِّرُوا، وَبَشِّرُوا وَلَا تُنَفِّرُوا', meaning: 'Kolaylaştırın, zorlaştırmayın; müjdeleyin, nefret ettirmeyin.', ref: 'Buhârî, 69' },
  { arabic: 'وَالْكَلِمَةُ الطَّيِّبَةُ صَدَقَةٌ', meaning: 'Güzel söz sadakadır.', ref: 'Buhârî, 2989' },
  { arabic: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ', meaning: 'Sizin en hayırlınız, Kur’an’ı öğrenen ve öğretendir.', ref: 'Buhârî, 5027' },
  { arabic: 'مَنْ لَا يَرْحَمُ لَا يُرْحَمُ', meaning: 'Merhamet etmeyene merhamet edilmez.', ref: 'Buhârî, 5997' },
  { arabic: 'كُلُّ مَعْرُوفٍ صَدَقَةٌ', meaning: 'Her iyilik sadakadır.', ref: 'Buhârî, 6021' },
  { arabic: 'لَا تَغْضَبْ', meaning: 'Öfkelenme.', ref: 'Buhârî, 6116' },
  { arabic: 'الْحَيَاءُ لَا يَأْتِي إِلَّا بِخَيْرٍ', meaning: 'Hayâ ancak hayır getirir.', ref: 'Buhârî, 6117' },
  { arabic: 'أَحَبَّ الْأَعْمَالِ أَدْوَمُهَا إِلَى اللَّهِ، وَإِنْ قَلَّ', meaning: 'Allah’a en sevimli gelen amel, az da olsa devamlı olanıdır.', ref: 'Buhârî, 6464' },
  { arabic: 'إِنَّ اللَّهَ رَفِيقٌ يُحِبُّ الرِّفْقَ فِي الْأَمْرِ كُلِّهِ', meaning: 'Allah refîktir (yumuşak davranır); her işte yumuşaklığı sever.', ref: 'Buhârî, 6927' },
];

export function hadisOfDay(date = new Date()): Hadis {
  const start = new Date(date.getFullYear(), 0, 0).getTime();
  return HADISLER[Math.floor((date.getTime() - start) / 86400000) % HADISLER.length];
}
