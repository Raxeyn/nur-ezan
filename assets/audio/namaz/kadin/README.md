# Kadın Hoca Namaz Rehberi Ses Dosyaları (MP3)

Kadın rehberi şu an ortak kayıtları kullanır (`../ortak/`); kadın hocaya özel kayıt henüz yoktur.
Kadınlar farz namazda kamet getirmediği için `kamet` adımı yoktur.

Kaydı olmayan adımlar (uygulama **"Ses dosyası bekleniyor"** gösterir, yapay ses çalmaz):
`niyet`, `tekbir`, `celse`, `selam`.

Kadın hocaya özel bir kayıt eklemek için MP3'ü bu klasöre koyup `data/prayerGuideFemale.ts` içindeki
`FEMALE_AUDIO_SOURCES` kaydını ilgili `require('../assets/audio/namaz/kadin/<dosya>.mp3')` ile değiştirin.
Görseller (kıyam, rükû, secde, ka'de, tekbir) erkek ve kadın için ayrı ve eksiksizdir: `assets/images/namaz/`.
