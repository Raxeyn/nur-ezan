# Taha · Ezan & Namaz Rehberi

Koyu cam (glassmorphism) tasarımlı, pil dostu ve reklamsız bir ezan ve namaz rehberi.
Namaz kılmayı hiç bilmeyen birini bile yargılamadan, adım adım namaza alıştırmak için tasarlandı.

**Teknolojiler:** Expo SDK 58 · TypeScript · Expo Router · NativeWind v4 · Reanimated 4 · expo-notifications · expo-audio · expo-location · AsyncStorage · expo-updates

> Not: `expo-av` SDK 58'de artık yok. Ses için onun yerini alan `expo-audio` kullanılıyor.

## Özellikler
- **Vakitler (ana ekran):** Siyah-lila marka teması, dairesel geri sayım, altı vakit, günlük ilerleme (namaz, Kur’an, zikir, seri), günün ayeti / duası / hadisi, kıble, hicrî takvim ve hava durumu (MET Norway).
- **Bildirim paneli:** Küçük ve genişletilmiş vakit kartı; `NurPrayerNotification.java` ve `NurTick.java` (alarmlar) uygulama kapalıyken ve telefon yeniden başlayınca da günceller. 5–30 dk ön uyarı, ezan, hicrî gün ve hatırlatmalar Ayarlar → Bildirimleri düzenle ekranından yönetilir.
- **Benimle Kıl:** Erkek veya kadın hoca seçimi, rekat takibi ve Kıyam → Rükû → Secde → Ka'de postür akışı. Arapça metin, okunuş ve anlam birlikte gösterilir. Karaoke vurgusu, gerçek insan sesi MP3 anlatım (yapay ses/TTS yok) ve titreşim var. Geçiş otomatik ya da manuel olabilir.
- **Dualar & Ramazan:** İftar ve sahur sayacı, günün Ramazan ayeti veya hadisi, Sabah / Huzur / Şifa duaları, titreşimli zikirmatik ve mübarek günler takvimi.
- **Abdest ve gusül** (`app/abdest.tsx`, `data/abdest.ts`): resimli adımlar; çizimleri `scripts/abdest-art.py` üretir.
- **Bildirim kartı stilleri:** beş stil (`STICKY_STYLES`), önizleme ve seçim `components/StickyCard.tsx`.
- **Takip:** Beş vakit namaz takibi (kılındı / cemaatle / kaza / kılınmadı / muaf), haftalık görünüm, seri, kaza borcu hesabı. Namaz sonrası bildirimdeki "Kıldım" düğmesiyle de işaretlenir. Veri yalnızca cihazda (`nur.tracker.v1`).
- **Ayarlar:** Ezan sesi (İstanbul, Mekke, Medine veya özel ses), "Ezana 5 Dk Kala" uyarısı, Hafif Mod, pil optimizasyonu yönlendirmeleri ve güncelleme kontrolü.
- **Yedek:** Ayarlar → Yedekle ve geri yükle (`services/backup.ts`); dosya kullanıcının seçtiği yere kaydedilir. **Gizlilik:** `GIZLILIK.md` ve uygulama içi sayfa.
- **İmza:** kendi anahtarımızla imzalama `IMZA.md` içinde anlatılır.
- **Ücretsiz:** bütün özellikler herkese açıktır, satın alma yoktur; dua isteği sayfası `app/destek.tsx`. Dağıtım farkları `services/magaza.ts`.
- **Mübarek günler:** resmî tarihler `data/diniGunler.ts` (her yıl sonunda yeni yılı ekleyin); kandilden bir akşam önce ve günü gelince bildirim.
- **Google Play sürümü:** `play` dalına gönderilince `.github/workflows/play.yml` mağaza dosyasını (AAB) derler. Farkları `app.config.ts` (izinler, OTA kapalı) ve `scripts/play-hazirla.js` içindedir.
- **Çevrimdışı:** AlAdhan API'den (Diyanet metodu, `method=13`) 30 günlük vakit alınır ve cihazda saklanır.
- **Widget'lar:** Android'de 13 widget (`constants/widgets.ts`, `NurWidgets.java`, `plugins/withAndroidWidget.js` aynı listeyi taşır; test denetler). Çizim `NurPainter.java` içinde Canvas ile yapılır, geri sayımı sistemin Chronometer'ı yürütür. iOS için şablon `widgets/ios/` klasöründe.
- **Güncelleme:** Arayüz değişiklikleri `expo-updates` ile OTA gelir (açılışta sessizce indirilir, sonraki açılışta ya da onayla uygulanır). Yeni APK sadece yerel (native) bir değişiklik olduğunda önerilir.

## Mimari özeti
- **Tasarım sistemi:** renkler `constants/theme.ts`, yazı `constants/typography.ts`, simgeler `components/Icon.tsx` (Lucide, ISC), Arapça yazı tipi Amiri Quran (OFL). Ekranlar `PageHeader`, `Section`, `GlassCard`, `Segmented`, `PlayButton`, `StateView`, `BottomSheet` ile kurulur; yeni ekranda bunları kullanın.
- **Ses:** tek ortak oynatıcı `services/audioService.ts` (`useAudio`, `toggleSound`); radyo ve tilavet `MiniPlayer` ile her sekmeden yönetilir.
- **Veri:** küçük kayıtlar AsyncStorage'da (Android'de toplam 6 MB sınırı), sureler `services/fileCache.ts` ile dosyada. Ağ istekleri `services/http.ts` üzerinden (süre aşımı + günlük).
- **Testler:** `npm test` (Vitest, `tests/`); CI her yayından önce çalıştırır.

## Geliştirme
```bash
npm install
npx expo run:android     # geliştirme derlemesi (Expo Go yeterli değil: yerel modüller var)
npm run typecheck
```
Node.js **22.13+** gerekir.

## Özelleştirme (Ayarlar sekmesinden)
- **Tema ve Renkler** (`app/tema-ayar.tsx`): Vakte Göre (Seher / Gündüz / İkindi / Akşam / Gece tonları), Koyu, Açık, AMOLED siyah; vurgu rengi; yazı boyutu ölçeği.
- **Bildirimleri Düzenle** (`app/bildirim-ayar.tsx`): her vakit için ayrı aç/kapat, ezan sesi (`assets/audio/ezan/*.mp3`), tam vakit + 5 dk önce uyarı, titreşim, sessiz / sadece görsel. Ses ve titreşim Android bildirim kanallarına bağlıdır; kanal seçimi `services/notificationService.ts` → `planFor`.
- **Widget'lar ekranı** (`app/widget-ayar.tsx`): önizlemeler telefondaki gerçek çizimdir, dokununca ana ekrana eklenir; renk, yoğunluk, yazı boyutu, sayaç. Ayarlar `nur.widget` verisiyle widget'a gider.
- **Görünümü özelleştir** (`app/gorunum.tsx`): simge stili, cam etkisi, ana ekranda görünen bölümler.
- **Karşılama**: ana ekranda saate göre selam + isim/hitap, Cuma / Kandil / Ramazan / Arefe / Bayram mesajları (`services/greeting.ts`, hicrî tarih vakit önbelleğinden gelir, çevrimdışı çalışır).

Tüm ayarlar `nur.settings.v1` altında kalıcıdır; eski sürümlerin `prayerToggles` / `preAlert5` ayarları açılışta `prayerNotifs`'e taşınır.
Yerel modül (`modules/`) native değişikliktir: `runtimeVersion` (fingerprint) değişir ve bir sonraki yayın OTA yerine yeni APK olur.

## Ezan sesleri
`assets/audio/ezan/` içindeki gerçek müezzin MP3'leri hem uygulama içinde hem bildirim sesi olarak kullanılır (ayrıntı: o klasördeki README).
"5 Dk Kala" uyarısı sistemin varsayılan bildirim sesini çalar. Yapay/TTS ses kullanılmaz.
Kontrol: `npm run check:assets` (kırık asset bağlantısı, bildirim sesi/kanal bağı, eksik rehber sesleri).

## Otomatik yayın (GitHub Actions)
`main` dalına her `git push` yaptığınızda `.github/workflows/deploy.yml` çalışır ve önce `tsc` + asset kontrolü yapar. Sonra:
- **Sadece JS/TS/asset değiştiyse** → yalnızca OTA güncellemesi yayınlanır (APK derlenmez, kullanıcılar uygulamayı açınca sessizce alır).
- **Yerel (native) bir şey değiştiyse** (`package.json`, `app.json`, config plugin'leri, `widgets/`, bildirim sesleri, ikonlar…) → yeni APK derlenip **Releases**'a `Taha-v1.0.<n>.apk` olarak yüklenir.

Karar `runtimeVersion` ile verilir (`app.json` → `runtimeVersion.policy = "fingerprint"`): bu hash native'i etkileyen her şeyden hesaplanır
ve son release'inkiyle karşılaştırılır. Uygulama yalnızca release'in `runtimeVersion`'ı kendisininkinden farklıysa "Yeni APK" bildirimi gösterir.

**Gerekli GitHub Secret:** `EXPO_TOKEN` (https://expo.dev/settings/access-tokens). Yoksa OTA adımı net bir hata mesajıyla durur.
Elle başlatmak için: **Actions → Yayınla (OTA veya APK) → Run workflow** (APK'yı zorlamak için `force_apk`).

Telefondan Releases sayfasını açıp APK'yı indirerek kurabilirsiniz.
