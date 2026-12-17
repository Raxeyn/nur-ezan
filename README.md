# NÛR · Ezan & Namaz Rehberi

Koyu cam (glassmorphism) tasarımlı, pil dostu ve tamamen **ücretsiz** bir ezan ve namaz rehberi. Reklam ve abonelik yok.
Namaz kılmayı hiç bilmeyen birini bile yargılamadan, adım adım namaza alıştırmak için tasarlandı.

**Teknolojiler:** Expo SDK 58 · TypeScript · Expo Router · NativeWind v4 · Reanimated 4 · expo-notifications · expo-audio · expo-location · AsyncStorage · expo-updates

> Not: `expo-av` SDK 58'de artık yok. Ses için onun yerini alan `expo-audio` kullanılıyor.

## Özellikler
- **Vakitler:** Dairesel geri sayım halkası, günlük vakitler, günün ayeti ve "3 rekat akşam farzı" mikro-hedefi.
- **Benimle Kıl:** Erkek veya kadın hoca seçimi, rekat takibi ve Kıyam → Rükû → Secde → Ka'de postür akışı. Arapça metin, okunuş ve anlam birlikte gösterilir. Karaoke vurgusu, sesli anlatım (TTS) ve titreşim var. Geçiş otomatik ya da manuel olabilir.
- **Dualar & Ramazan:** İftar ve sahur sayacı, günün Ramazan ayeti veya hadisi, Sabah / Huzur / Şifa duaları, titreşimli zikirmatik ve mübarek günler takvimi.
- **Ayarlar:** Ezan sesi (İstanbul, Mekke, Medine veya özel ses), "Ezana 5 Dk Kala" uyarısı, uygulama adını değiştirme, Hafif Mod, pil optimizasyonu yönlendirmeleri ve güncelleme kontrolü.
- **Çevrimdışı:** AlAdhan API'den (Diyanet metodu, `method=13`) 30 günlük vakit alınır ve cihazda saklanır.
- **Widget'lar:** Android widget'ları "Vakte Kalan Süre" ve "Günün Ayeti" otomatik kurulur. iOS için şablon `widgets/ios/` klasöründe.
- **Güncelleme:** OTA ile `expo-updates`, yeni APK için GitHub Releases kontrolü.

## Geliştirme
```bash
npm install
npx expo run:android     # geliştirme derlemesi (Expo Go yeterli değil: yerel modüller var)
npm run typecheck
```
Node.js **22.13+** gerekir.

## Ezan sesleri
`assets/sounds/` klasöründeki dosyalar **yer tutucu tonlardır**. Kendi ezan kayıtlarınızı aynı adlarla koyun:
`ezan_istanbul.wav`, `ezan_mekke.wav`, `ezan_medine.wav`, `uyari.wav`. Bunlar küçük harfli `.wav` dosyaları olmalı.
iOS bildirim sesini en fazla 30 saniye çalar. Android tüm dosyayı çalar.

## GitHub'dan otomatik APK
`main` dalına her `git push` yaptığınızda `.github/workflows/build-apk.yml` çalışır:
1. APK'yı derler.
2. **Releases** sekmesine `NUR-v1.0.<n>.apk` olarak yükler.

Telefondan Releases sayfasını açıp APK'yı indirerek kurabilirsiniz. Uygulama yeni bir sürüm çıktığında kendisi haber verir.

Elle başlatmak için: **Actions → APK Derle ve Yayınla → Run workflow**.

### GitHub Secrets (isteğe bağlı: OTA güncellemeleri için)
Sadece APK için hiçbir secret **gerekmez**. Kod ve arayüz değişikliklerinin APK kurmadan gelmesini (OTA) istiyorsanız:

1. `npx eas-cli@latest login` ve ardından `npx eas-cli@latest init` komutlarını çalıştırın. Çıkan **Project ID**'yi kopyalayın.
2. expo.dev → Account Settings → **Access Tokens** sayfasından bir token oluşturun.
3. GitHub → Repo → **Settings → Secrets and variables → Actions → New repository secret** yolundan şunları ekleyin:
   - `EXPO_TOKEN` → expo.dev token'ı
   - `EAS_PROJECT_ID` → Project ID

> `runtimeVersion` değeri `app.json` içinde `"1"`. Yerel (native) bir paket eklediğinizde bu değeri artırın. Böylece OTA paketi eski APK'lara gitmez.

## Yeni sürüm yayınlamak
```bash
git add .
git commit -m "Yeni özellik: ..."
git push origin main
```
Sürüm numarası (`1.0.<derleme no>`) otomatik artar. Birkaç dakika sonra APK Releases sekmesinde görünür.

## Klasör yapısı
```
app/                 Expo Router ekranları ((tabs)/index, benimle-kil, dualar-ramazan, ayarlar)
components/          Cam kart, geri sayım halkası, zikirmatik, karaoke, postür figürü…
context/             Ayarlar ve vakit sağlayıcıları
hooks/               useTheme (vakte göre tema), useNow, useHaptics
services/            locationService, prayerTimeService, notificationService, updateService, widgetService…
data/                Ayetler, dualar, Ramazan içerikleri, namaz akış motoru
plugins/             Android widget config plugin'i
widgets/             Android (Java/XML) ve iOS (SwiftUI) widget şablonları
.github/workflows/   Otomatik APK derleme
```
