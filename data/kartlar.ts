/** Kart tasarımındaki kutlama şablonları. Metinleri kullanıcı değiştirebilir. */
export interface Tebrik {
  id: string;
  label: string;
  title: string;
  messages: string[];
}

const KANDIL = [
  'Bu mübarek gecede dualarınız kabul, gönlünüz huzurlu olsun.',
  'Rabbim bu geceyi bağışlanmamıza, birliğimize ve hayırlara vesile kılsın.',
  'Ettiğiniz dualar geri çevrilmesin, kandiliniz mübarek olsun.',
];
const kandil = (id: string, label: string, title: string): Tebrik => ({ id, label, title, messages: KANDIL });

export const TEBRIKLER: Tebrik[] = [
  {
    id: 'cuma',
    label: 'Cuma',
    title: 'Hayırlı Cumalar',
    messages: [
      'Cumanız mübarek, dualarınız kabul olsun.',
      'Rabbim bu cumayı hayırlara, huzura ve berekete vesile kılsın.',
      'Gönlünüzden geçen hayırlı dualar kabul olsun.',
      'Sofranız bereketli, eviniz huzurlu, kalbiniz ferah olsun.',
    ],
  },
  kandil('mirac', 'Miraç Kandili', 'Miraç Kandiliniz mübarek olsun'),
  kandil('berat', 'Berat Kandili', 'Berat Kandiliniz mübarek olsun'),
  kandil('regaib', 'Regaib Kandili', 'Regaib Kandiliniz mübarek olsun'),
  kandil('mevlid', 'Mevlid Kandili', 'Mevlid Kandiliniz mübarek olsun'),
  kandil('kadir', 'Kadir Gecesi', 'Kadir Geceniz mübarek olsun'),
  { id: 'ramazan', label: 'Ramazan', title: 'Hayırlı Ramazanlar', messages: ['Oruçlarınız, dualarınız ve iyilikleriniz kabul olsun.', 'On bir ayın sultanı evinize huzur ve bereket getirsin.'] },
  { id: 'ramazan-bayrami', label: 'Ramazan Bayramı', title: 'Ramazan Bayramınız mübarek olsun', messages: ['Sevdiklerinizle birlikte nice bayramlara.', 'Tuttuğunuz oruçlar kabul, bayramınız huzurlu olsun.'] },
  { id: 'kurban-bayrami', label: 'Kurban Bayramı', title: 'Kurban Bayramınız mübarek olsun', messages: ['Kurbanlarınız ve dualarınız kabul olsun.', 'Sevdiklerinizle sağlık ve huzur dolu bir bayram dilerim.'] },
];
