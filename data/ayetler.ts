export interface Ayet {
  arabic: string;
  meaning: string;
  ref: string;
}

/** Günün ayeti havuzu — anlamlar kısa ve sade Türkçe ifadelerdir. */
export const AYETLER: Ayet[] = [
  { arabic: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', meaning: 'Şüphesiz zorlukla beraber bir kolaylık vardır.', ref: 'İnşirâh 94:6' },
  { arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', meaning: 'Bilin ki kalpler ancak Allah’ı anmakla huzur bulur.', ref: 'Ra’d 13:28' },
  { arabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا', meaning: 'Allah hiç kimseye gücünün yetmeyeceği bir yük yüklemez.', ref: 'Bakara 2:286' },
  { arabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ', meaning: 'Ey iman edenler! Sabır ve namazla yardım dileyin. Allah sabredenlerle beraberdir.', ref: 'Bakara 2:153' },
  { arabic: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ', meaning: 'Kullarım beni sorarsa, bilsinler ki ben çok yakınım; bana dua edenin duasına karşılık veririm.', ref: 'Bakara 2:186' },
  { arabic: 'لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا', meaning: 'Allah’ın rahmetinden ümidinizi kesmeyin. Allah bütün günahları bağışlar.', ref: 'Zümer 39:53' },
  { arabic: 'إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنكَرِ', meaning: 'Namaz, insanı çirkin işlerden ve kötülükten alıkoyar.', ref: 'Ankebût 29:45' },
  { arabic: 'وَأَقِمِ الصَّلَاةَ لِذِكْرِي', meaning: 'Beni anmak için namaz kıl.', ref: 'Tâhâ 20:14' },
  { arabic: 'مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَىٰ', meaning: 'Rabbin seni terk etmedi, sana darılmadı da.', ref: 'Duhâ 93:3' },
  { arabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ', meaning: 'Siz beni anın ki ben de sizi anayım.', ref: 'Bakara 2:152' },
  { arabic: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ', meaning: 'Kim Allah’a güvenip dayanırsa, O ona yeter.', ref: 'Talâk 65:3' },
  { arabic: 'قَدْ أَفْلَحَ الْمُؤْمِنُونَ ۝ الَّذِينَ هُمْ فِي صَلَاتِهِمْ خَاشِعُونَ', meaning: 'Namazlarında huşû içinde olan mü’minler gerçekten kurtuluşa ermiştir.', ref: 'Mü’minûn 23:1-2' },
  { arabic: 'إِنَّ الْحَسَنَاتِ يُذْهِبْنَ السَّيِّئَاتِ', meaning: 'Şüphesiz iyilikler kötülükleri giderir.', ref: 'Hûd 11:114' },
  { arabic: 'وَلَا تَهِنُوا وَلَا تَحْزَنُوا وَأَنتُمُ الْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ', meaning: 'Gevşemeyin, üzülmeyin; inanıyorsanız üstün olan sizsiniz.', ref: 'Âl-i İmrân 3:139' },
];

export function ayetOfDay(date = new Date()): Ayet {
  const start = new Date(date.getFullYear(), 0, 0).getTime();
  const day = Math.floor((date.getTime() - start) / 86400000);
  return AYETLER[day % AYETLER.length];
}
