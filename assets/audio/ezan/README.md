# Ezan Ses Dosyaları (Gerçek Müezzin Kaydı / MP3)

Bu klasördeki MP3'ler hem uygulama içi önizlemede hem de vakitte bildirim sesi olarak çalar:

- `istanbul.mp3`, `mekke.mp3`, `medine.mp3`, `sabah.mp3`, `kudus.mp3`, `misir.mp3`

Yeni ezan eklemek için:
1. MP3'ü buraya koyun. Dosya adı **küçük harf, rakam ve `_`** içermeli (Android `res/raw` kuralı), ör. `bursa.mp3`.
2. `constants/sounds.ts` içine yeni kaydı ekleyin (`file`, `channelId`, `require`).
3. `app.json` → `expo-notifications` → `sounds` listesine dosyayı ekleyin.
4. `npm run check:assets` ile bağlantıları doğrulayın. (CI'da da çalışır.)

Not: bildirim kanalının sesi oluşturulduktan sonra değiştirilemez; mevcut bir kanalın sesini değiştirirseniz `channelId`'yi de yükseltin (ör. `-v3`).
"5 Dk Kala" uyarısı yapay ses kullanmaz, sistemin varsayılan bildirim sesini çalar.
Uygulama içindeki **Ayarlar → Özel MP3 Ezan Ekle** ile telefondaki herhangi bir MP3 de seçilebilir.
