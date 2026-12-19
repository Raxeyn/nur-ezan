# Erkek Hoca Namaz Rehberi Ses Dosyaları (MP3)

Bu klasörde yalnızca erkek hocaya özel kayıtlar durur. Ortak okumalar (`subhaneke`, `besmele`, `fatiha`, `ihlas`,
`kevser`, `ruku`, `kavme`, `secde`, `tahiyyat`, `salli`, `barik`) `../ortak/` içindedir; Rabbenâ duası `assets/audio/dualar/huzur-4.mp3`'ten gelir.

Şu an bulunan: `kamet.mp3`.

Kaydı olmayan adımlar (uygulama **"Ses dosyası bekleniyor"** gösterir, yapay ses çalmaz):
`niyet`, `tekbir`, `celse`, `selam`.

Eklemek için MP3'ü koyup `data/prayerGuideMale.ts` içindeki `MALE_AUDIO_SOURCES` kaydını `null` yerine `require(...)` yapın.
`npm run check:assets` hangi adımların hâlâ eksik olduğunu listeler.
