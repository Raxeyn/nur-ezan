/**
 * Google Play derlemesinden önce çalışır (yalnızca GitHub Actions; çalışma kopyasını değiştirir, depoya yazılmaz):
 * ticari kullanım hakkı olmayan Esma seslerini paketten çıkarır.
 */
const fs = require('fs');
fs.writeFileSync('data/esmaSes.ts', "import type { AudioSource } from 'expo-audio';\n\nexport const ESMA_SES: Record<number, AudioSource> = {};\n");
fs.rmSync('assets/audio/esma', { recursive: true, force: true });
console.log('Play sürümü hazır.');
