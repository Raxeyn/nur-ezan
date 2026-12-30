# İmza anahtarı

Android, bir güncellemeyi yalnızca kurulu uygulamayla aynı kişinin imzaladığından emin olursa kurar. 1.1.52'ye kadar olan sürümler
herkesin bildiği hata ayıklama anahtarıyla imzalandı. `scripts/imzala.sh`, APK'yı Taha'nın kendi anahtarıyla imzalar.

## GitHub'a eklenecek iki kayıt
Depo → **Settings → Secrets and variables → Actions → New repository secret**

| Ad | İçerik |
| --- | --- |
| `TAHA_KEYSTORE_BASE64` | Anahtar dosyasının (PKCS12, takma ad `taha`) base64 hâli |
| `TAHA_KEYSTORE_PASSWORD` | Anahtar dosyasının parolası |

Bilgisayarda üretmek için:
```bash
keytool -genkeypair -keystore taha.p12 -storetype PKCS12 -alias taha -keyalg RSA -keysize 4096 -validity 12000 -dname "CN=Taha"
base64 -w0 taha.p12
```

## Bilinmesi gerekenler
- **Anahtarı ve parolasını kaybetme, kimseyle paylaşma, depoya koyma.** Kaybolursa telefonlardaki uygulama güncellenemez; silinip yeniden kurulması gerekir.
- Kayıtlar yokken derleme eski anahtarla sürer. Yeni anahtarla bir sürüm çıktıktan sonra kayıtlar silinir ya da anahtar değişirse yayın durur.
- Geçişte uygulamayı silmek gerekmez: eski anahtar yenisine devredilir (APK imza şeması v3). Android 9 ve üstü artık eski anahtarı kabul etmez;
  Android 7 ve 8 bu devri bilmediği için eski imzayla güncellenmeyi sürdürür.
