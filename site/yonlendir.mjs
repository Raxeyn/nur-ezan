/** Eski adresi (raxeyn.github.io/nur-ezan) yeni siteye yönlendiren sayfaları üretir: node site/yonlendir.mjs <çıktı klasörü> */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const { adres } = JSON.parse(readFileSync(new URL('ayar.json', import.meta.url), 'utf8'));
const out = process.argv[2];
for (const yol of ['', 'gizlilik/', 'sartlar/']) {
  const hedef = adres + yol;
  mkdirSync(join(out, yol), { recursive: true });
  writeFileSync(
    join(out, yol, 'index.html'),
    `<!DOCTYPE html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Taha</title><link rel="canonical" href="${hedef}"><meta http-equiv="refresh" content="0; url=${hedef}"><p>Taha’nın sitesi taşındı: <a href="${hedef}">${hedef}</a></p></html>\n`,
  );
}
writeFileSync(join(out, '.nojekyll'), '');
