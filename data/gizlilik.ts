/** Gizlilik metni: uygulama ekranı (app/gizlilik.tsx) ve GIZLILIK.md aynı içeriği anlatır; birini değiştirince diğerini de güncelleyin. */
export const PRIVACY_DATE = '30 Aralık 2026';

export const PRIVACY: { title: string; items: string[] }[] = [
  {
    title: 'Kısaca',
    items: ['Üyelik, reklam ve kullanım takibi yok.', 'Namaz takibin, zikirlerin ve ayarların yalnızca telefonunda durur. Geliştiriciye gönderilmez.', 'Karta koyduğun fotoğraf telefonunda işlenir; yalnızca sen paylaşırsan çıkar.'],
  },
  {
    title: 'Konum',
    items: [
      'Konumun yalnızca izin verirsen alınır; namaz vakitleri, kıble ve hava durumu için kullanılır.',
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
      'Expo ve GitHub: güncelleme kontrolü ve indirme.',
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
    items: ['Bildirim ve alarm: ezanı vaktinde okumak için.', 'Uygulama yükleme: yalnızca sen onaylarsan yeni sürümü kurmak için.', 'Pil ayarı: ezanın gecikmemesi için, yalnızca sen istersen.'],
  },
  {
    title: 'Verilerini silmek ve yedek',
    items: [
      'Uygulamayı kaldırınca telefondaki veriler silinir. Android’in kendi yedeklemesi açıksa bir kopyası Google hesabında kalabilir; oradan silebilirsin.',
      'Yedek dosyası yalnızca senin seçtiğin yere kaydedilir ve şifreli değildir.',
    ],
  },
  { title: 'İletişim', items: ['Soruların için: github.com/Raxeyn/nur-ezan/issues'] },
];
