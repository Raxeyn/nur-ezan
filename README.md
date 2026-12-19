# NÛR · Ezan & Namaz Rehberi

Koyu cam (glassmorphism) tasarımlı, pil dostu ve tamamen **ücretsiz** bir ezan ve namaz rehberi. Reklam ve abonelik yok.
Namaz kılmayı hiç bilmeyen birini bile yargılamadan, adım adım namaza alıştırmak için tasarlandı.

**Teknolojiler:** Expo SDK 58 · TypeScript · Expo Router · NativeWind v4 · Reanimated 4 · expo-notifications · expo-audio · expo-location · AsyncStorage · expo-updates

> Not: `expo-av` SDK 58'de artık yok. Ses için onun yerini alan `expo-audio` kullanılıyor.

## Özellikler
- **Vakitler:** Dairesel geri sayım halkası, günlük vakitler, günün ayeti ve "3 rekat akşam farzı" mikro-hedefi.
- **Benimle Kıl:** Erkek veya kadın hoca seçimi, rekat takibi ve Kıyam → Rükû → Secde → Ka'de postür akışı. Arapça metin, okunuş ve anlam birlikte gösterilir. Karaoke vurgusu, gerçek insan sesi MP3 anlatım (yapay ses/TTS yok) ve titreşim var. Geçiş otomatik ya da manuel olabilir.
- **Dualar & Ramazan:** İftar ve sahur sayacı, günün Ramazan ayeti veya hadisi, Sabah / Huzur / Şifa duaları, titreşimli zikirmatik ve mübarek günler takvimi.
- **Ayarlar:** Ezan sesi (İstanbul, Mekke, Medine veya özel ses), "Ezana 5 Dk Kala" uyarısı, uygulama adını değiştirme, Hafif Mod, pil optimizasyonu yönlendirmeleri ve güncelleme kontrolü.
- **Çevrimdışı:** AlAdhan API'den (Diyanet metodu, `method=13`) 30 günlük vakit alınır ve cihazda saklanır.
- **Widget'lar:** Android widget'ları "Vakte Kalan Süre" ve "Günün Ayeti" otomatik kurulur. iOS için şablon `widgets/ios/` klasöründe.
- **Güncelleme:** Arayüz değişiklikleri `expo-updates` ile OTA gelir (açılışta sessizce indirilir, sonraki açılışta ya da onayla uygulanır). Yeni APK sadece yerel (native) bir değişiklik olduğunda önerilir.

## Geliştirme
```bash
npm install
npx expo run:android     # geliştirme derlemesi (Expo Go yeterli değil: yerel modüller var)
npm run typecheck
```
Node.js **22.13+** gerekir.

## Ezan sesleri
`assets/audio/ezan/` içindeki gerçek müezzin MP3'leri hem uygulama içinde hem bildirim sesi olarak kullanılır (ayrıntı: o klasördeki README).
"5 Dk Kala" uyarısı sistemin varsayılan bildirim sesini çalar. Yapay/TTS ses kullanılmaz.
Kontrol: `npm run check:assets` (kırık asset bağlantısı, bildirim sesi/kanal bağı, eksik rehber sesleri).

## Otomatik yayın (GitHub Actions)
`main` dalına her `git push` yaptığınızda `.github/workflows/deploy.yml` çalışır ve önce `tsc` + asset kontrolü yapar. Sonra:
- **Sadece JS/TS/asset değiştiyse** → yalnızca OTA güncellemesi yayınlanır (APK derlenmez, kullanıcılar uygulamayı açınca sessizce alır).
- **Yerel (native) bir şey değiştiyse** (`package.json`, `app.json`, config plugin'leri, `widgets/`, bildirim sesleri, ikonlar…) → yeni APK derlenip **Releases**'a `NUR-v1.0.<n>.apk` olarak yüklenir.

Karar `runtimeVersion` ile verilir (`app.json` → `runtimeVersion.policy = "fingerprint"`): bu hash native'i etkileyen her şeyden hesaplanır
ve son release'inkiyle karşılaştırılır. Uygulama yalnızca release'in `runtimeVersion`'ı kendisininkinden farklıysa "Yeni APK" bildirimi gösterir.

**Gerekli GitHub Secret:** `EXPO_TOKEN` (https://expo.dev/settings/access-tokens). Yoksa OTA adımı net bir hata mesajıyla durur.
Elle başlatmak için: **Actions → Yayınla (OTA veya APK) → Run workflow** (APK'yı zorlamak için `force_apk`).

Telefondan Releases sayfasını açıp APK'yı indirerek kurabilirsiniz.
