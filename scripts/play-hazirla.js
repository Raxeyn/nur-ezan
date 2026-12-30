/**
 * Google Play derlemesinden önce çalışır (yalnızca GitHub Actions; çalışma kopyasını değiştirir, depoya yazılmaz):
 *  - satın alma modülünü (expo-iap) yerel derlemeye katar,
 *  - ticari kullanım hakkı olmayan Esma seslerini paketten çıkarır.
 */
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
delete pkg.expo.autolinking;
fs.writeFileSync('package.json', `${JSON.stringify(pkg, null, 2)}\n`);
fs.writeFileSync('data/esmaSes.ts', "import type { AudioSource } from 'expo-audio';\n\nexport const ESMA_SES: Record<number, AudioSource> = {};\n");
fs.rmSync('assets/audio/esma', { recursive: true, force: true });
console.log('Play sürümü hazır.');
