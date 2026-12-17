export interface RamazanItem {
  type: 'ayet' | 'hadis';
  arabic?: string;
  text: string;
  ref: string;
}

export const RAMAZAN_ICERIK: RamazanItem[] = [
  { type: 'ayet', arabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ كَمَا كُتِبَ عَلَى الَّذِينَ مِن قَبْلِكُمْ لَعَلَّكُمْ تَتَّقُونَ', text: 'Ey iman edenler! Oruç, sizden öncekilere farz kılındığı gibi size de farz kılındı; umulur ki korunursunuz.', ref: 'Bakara 2:183' },
  { type: 'ayet', arabic: 'شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ', text: 'Ramazan ayı, insanlara yol gösterici olarak Kur’an’ın indirildiği aydır.', ref: 'Bakara 2:185' },
  { type: 'ayet', arabic: 'لَيْلَةُ الْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ', text: 'Kadir gecesi bin aydan daha hayırlıdır.', ref: 'Kadr 97:3' },
  { type: 'hadis', text: 'Kim inanarak ve karşılığını Allah’tan bekleyerek Ramazan orucunu tutarsa, geçmiş günahları bağışlanır.', ref: 'Buhârî' },
  { type: 'hadis', text: 'Sahur yapın; çünkü sahurda bereket vardır.', ref: 'Buhârî, Müslim' },
  { type: 'hadis', text: 'Oruçlunun iki sevinci vardır: biri iftar ettiği an, diğeri Rabbine kavuştuğu an.', ref: 'Müslim' },
  { type: 'hadis', text: 'İnsanlar iftarı acele ettikleri sürece hayır üzere olmaya devam ederler.', ref: 'Buhârî' },
];

export function ramazanItemOfDay(date = new Date()): RamazanItem {
  return RAMAZAN_ICERIK[date.getDate() % RAMAZAN_ICERIK.length];
}
