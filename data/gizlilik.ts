import { HAS_LOCK_SCREEN } from '@/services/magaza';

/** Gizlilik metni: uygulama ekranı (app/gizlilik.tsx) ve GIZLILIK.md aynı içeriği anlatır; birini değiştirince diğerini de güncelleyin. */
export const PRIVACY_DATE = '31 Aralık 2026';

const SECTIONS: { title: string; items: string[] }[] = [
  {
    title: 'Kısaca',
    items: ['Üyelik, reklam ve kullanım takibi yok.', 'Namaz takibin, zikirlerin ve ayarların yalnızca telefonunda durur. Geliştiriciye gönderilmez.', 'Karta koyduğun fotoğraf telefonunda işlenir; yalnızca sen paylaşırsan çıkar.'],
  },
  {
    title: 'Konum',
    items: [
      'Konumun yalnızca izin verirsen alınır; namaz vakitleri, kıble ve hava durumu için kullanılır. Uygulamayı açtığında başka bir şehirdeysen vakitler yeni yerine göre yenilenir; arka planda konum izlenmez. Kilit ekranı için seçtiğin fotoğraf telefonunda kalır, hiçbir yere gönderilmez.',
      'Vakitleri hesaplamak için konumun AlAdhan servisine, hava durumu için yaklaşık konumun MET Norway (Norveç Meteoroloji Enstitüsü) servisine gider. Adın veya hesabın gönderilmez.',
      'Yer adını bulmak için telefonunun kendi konum servisi (çoğu telefonda Google) kullanılır.',
      'İzin vermezsen vakitler İstanbul’a göre gösterilir.',
    ],
  },
  {
    title: 'İnternete ne zaman bağlanır?',
    items: [
      'AlAdhan: namaz vakitleri ve hicrî tarih.',
      'MET Norway: hava durumu (CC BY 4.0).',
      'Al Quran Cloud ve Islamic Network: Kur’an meali ve tilavet.',
      'Radio Browser ve radyoların kendi yayın adresleri: radyo dinlerken.',
      'Expo ve GitHub: güncelleme kontrolü ve indirme (Google Play’den kurulan sürümde yoktur).',
      'Her internet bağlantısında olduğu gibi, bu servisler IP adresini görebilir. Kendi gizlilik kuralları geçerlidir.',
    ],
  },
  {
    title: 'Kilit ekranı izni',
    items: [
      'Kilit ekranında vakit özelliğini açarsan Android erişilebilirlik izni ister. İzin yalnızca vakit kartını çizmek ve ekrana dokunulunca gizlemek için kullanılır.',
      'Ekrandaki yazılar, şifren ve nereye dokunduğun okunmaz, kaydedilmez, gönderilmez.',
    ],
  },
  {
    title: 'Diğer izinler',
    items: ['Bildirim ve alarm: ezanı vaktinde okumak için.', 'Uygulama yükleme: yalnızca sen onaylarsan yeni sürümü kurmak için (Google Play sürümünde yoktur).', 'Pil ayarı: ezanın gecikmemesi için, yalnızca sen istersen.'],
  },
  {
    title: 'Saklama ve güvenlik',
    items: [
      'Geliştiricinin bir sunucusu yoktur; verilerin geliştiricide saklanmaz ve kimseye satılmaz.',
      'Kayıtların, sen silene ya da uygulamayı kaldırana kadar telefonunda durur.',
      'Konumun vakit ve hava servislerine şifreli bağlantıyla (HTTPS) gider. Bu servisler istek kayıtlarını kendi kurallarına göre bir süre tutabilir.',
      'Uygulama 13 yaşın altındaki çocuklara yönelik değildir.',
    ],
  },
  {
    title: 'Verilerini silmek ve yedek',
    items: [
      'Uygulamayı kaldırınca telefondaki veriler silinir. Android’in kendi yedeklemesi açıksa bir kopyası Google hesabında kalabilir; oradan silebilirsin.',
      'Yedek dosyası yalnızca senin seçtiğin yere kaydedilir ve şifreli değildir.',
    ],
  },
  { title: 'İletişim', items: ['Uygulama: Taha (Google Play’deki adı: Taha: Ezan Vakti, Namaz, Kıble). Paket adı: com.nur.ezan. Geliştirici: Raxeyn.', 'Soruların için: github.com/tahaezan/tahaezan.github.io/issues'] },
];

export const PRIVACY = SECTIONS.filter((s) => HAS_LOCK_SCREEN || s.title !== 'Kilit ekranı izni');
