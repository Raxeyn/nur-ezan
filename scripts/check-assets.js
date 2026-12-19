/**
 * Asset ve ses bağlantılarını doğrular (CI'da ve elle: npm run check:assets).
 *  - Kodda require() ile bağlanan asset dosyaları var mı?
 *  - app.json / app.config.ts içindeki ./assets/... yolları var mı?
 *  - Ezan sesleri: dosya var, Android res/raw adına uygun, expo-notifications `sounds` listesinde ve kanal kimlikleri benzersiz mi?
 *  - Namaz rehberi: erkek ve kadın için görseller tam mı? Hangi adımların sesi eksik? (uyarı, hata değil)
 * Hata varsa çıkış kodu 1 olur.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const errors = [];
const warnings = [];
const exists = (rel) => fs.existsSync(path.join(root, rel));
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const SKIP = new Set(['node_modules', 'android', 'ios', '.git', 'dist', '.expo']);
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx|js)$/.test(e.name)) out.push(full);
  }
  return out;
}

// 1) require ile bağlanan asset yolları
let requireCount = 0;
for (const file of walk(root)) {
  const src = fs.readFileSync(file, 'utf8');
  for (const m of src.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    if (!/(^|\/)assets\//.test(m[1])) continue;
    requireCount++;
    const target = path.resolve(path.dirname(file), m[1]);
    if (!fs.existsSync(target)) errors.push(`${path.relative(root, file)}: bulunamayan asset → ${m[1]}`);
  }
}

// 2) app.json / app.config.ts içindeki ./assets/... yolları
const appJson = JSON.parse(read('app.json'));
const configPaths = new Set();
(function collect(v) {
  if (typeof v === 'string' && /^\.\/assets\//.test(v)) configPaths.add(v);
  else if (Array.isArray(v)) v.forEach(collect);
  else if (v && typeof v === 'object') Object.values(v).forEach(collect);
})(appJson);
for (const p of configPaths) if (!exists(p)) errors.push(`app.json: bulunamayan dosya → ${p}`);

// 3) Ezan sesleri ↔ bildirim kanalı bağı
const soundsSrc = read('constants/sounds.ts');
const notifPlugin = (appJson.expo.plugins || []).find((p) => Array.isArray(p) && p[0] === 'expo-notifications');
const pluginSounds = new Set(((notifPlugin && notifPlugin[1].sounds) || []).map((s) => path.basename(s)));
const files = [...soundsSrc.matchAll(/\bfile:\s*'([^']+)'/g)].map((m) => m[1]);
const channels = [...soundsSrc.matchAll(/\bchannelId:\s*'([^']+)'/g)].map((m) => m[1]);
const mp3Paths = [...soundsSrc.matchAll(/\bmp3Path:\s*'([^']+)'/g)].map((m) => m[1]);
for (const f of files) {
  if (!/^[a-z0-9_]+\.mp3$/.test(f)) errors.push(`constants/sounds.ts: "${f}" Android res/raw adına uygun değil (küçük harf, rakam, _ ve .mp3)`);
  if (!pluginSounds.has(f)) errors.push(`constants/sounds.ts: "${f}" app.json → expo-notifications "sounds" listesinde yok (kanal sesi bağlanmaz)`);
}
for (const p of mp3Paths) if (!exists(p)) errors.push(`constants/sounds.ts: ezan dosyası yok → ${p}`);
for (const s of pluginSounds) {
  if (!/\.mp3$/i.test(s)) errors.push(`app.json: bildirim sesi MP3 olmalı → ${s}`);
}
if (new Set(files).size !== files.length) errors.push('constants/sounds.ts: aynı ses dosya adı birden fazla kez kullanılmış');
if (new Set(channels).size !== channels.length) errors.push('constants/sounds.ts: bildirim kanal kimlikleri benzersiz değil');

// 4) Namaz rehberi: görseller ve ses haritası
for (const hoca of ['erkek', 'kadin']) {
  for (const pose of ['tekbir', 'kiyam', 'ruku', 'secde', 'kade']) {
    const rel = `assets/images/namaz/${hoca}_${pose}.png`;
    if (!exists(rel)) errors.push(`namaz rehberi görseli eksik → ${rel}`);
  }
}
for (const [hoca, file] of [['erkek', 'data/prayerGuideMale.ts'], ['kadin', 'data/prayerGuideFemale.ts']]) {
  const src = read(file);
  const block = src.slice(src.indexOf('_AUDIO_SOURCES'), src.indexOf('_TARIF'));
  const missing = [...block.matchAll(/^\s*([a-z_]+):\s*null,/gm)].map((m) => m[1]);
  if (missing.length) warnings.push(`${hoca} hoca: ses kaydı yok (adım "Ses dosyası bekleniyor" gösterir) → ${missing.join(', ')}`);
}

// 5) Dua kayıtları (data/quranDuas.json → audioFile): eksikse uygulama "Ses dosyası bekleniyor" gösterir
const duaMissing = [...read('data/quranDuas.json').matchAll(/"audioFile":\s*"([^"]+)"/g)].map((m) => m[1]).filter((f) => !exists(f));
if (duaMissing.length) warnings.push(`dua kaydı yok (adım "Ses dosyası bekleniyor" gösterir) → ${duaMissing.join(', ')}`);

console.log(`require() ile bağlanan ${requireCount} asset, ${configPaths.size} config yolu, ${files.length} ezan sesi kontrol edildi.`);
for (const w of warnings) console.log(`UYARI: ${w}`);
for (const e of errors) console.error(`HATA: ${e}`);
if (errors.length) process.exit(1);
console.log('Asset kontrolü tamam.');
