/**
 * Taha tanıtım sitesini üretir: node site/uret.mjs <çıktı klasörü>
 * Kendiliğinden güncellenenler: sürüm (GitHub), gizlilik politikası (GIZLILIK.md), kandil ve bayramlar (data/diniGunler.ts).
 * Uygulama Play'e çıkınca ayar.json içindeki "playAdresi" doldurulur; düğmeler kendiliğinden açılır.
 */
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = dirname(fileURLToPath(import.meta.url));
const kok = join(site, '..');
const out = process.argv[2] ?? join(kok, 'site-cikti');
const ayar = JSON.parse(readFileSync(join(site, 'ayar.json'), 'utf8'));
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const surum = await fetch('https://api.github.com/repos/Raxeyn/nur-ezan/releases/latest', { headers: process.env.GH_TOKEN ? { authorization: `Bearer ${process.env.GH_TOKEN}` } : {} })
  .then((r) => (r.ok ? r.json() : null))
  .then((r) => r && { ad: r.tag_name.replace(/^v/, ''), gun: new Date(r.published_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' }) })
  .catch(() => null);

// data/diniGunler.ts: 2027: [ ['mirac', 'Miraç Kandili', '01-04', 'kandil'], … ]
const gunler = [...readFileSync(join(kok, 'data/diniGunler.ts'), 'utf8').matchAll(/^\s*(\d{4}): \[([\s\S]*?)^\s*\],/gm)].flatMap(([, yil, liste]) =>
  [...liste.matchAll(/\['[^']+', '([^']+)', '(\d\d-\d\d)', '\w+'\]/g)].map(([, ad, gun]) => ({ ad, tarih: `${yil}-${gun}` })),
);
if (!gunler.length) throw new Error('data/diniGunler.ts okunamadı');
const uzun = (t) => new Date(`${t}T12:00:00Z`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'UTC' });

const play = ayar.playAdresi;
const cagri = play
  ? `<div class="cagri"><a class="dugme" href="${esc(play)}">Google Play’den indir</a><small>Ücretsiz, reklamsız</small></div>`
  : `<div class="cagri"><span class="dugme bekle">Yakında Google Play’de</span><small>Ücretsiz inecek, reklamsız</small></div>`;

/** Güneşin o vakitteki yeri */
const gok = (x, y) => `<svg class="gok" viewBox="0 0 86 46" aria-hidden="true"><path d="M3 43Q43-34 83 43"/><circle cx="${x}" cy="${y}" r="7"/></svg>`;
const telefon = (resim, alt, tembel = true) => `<div class="telefon"><img src="varlik/${resim}.webp" width="720" height="1280" alt="${esc(alt)}"${tembel ? ' loading="lazy"' : ''}></div>`;

const VAKITLER = [
  { ad: 'Sabah', gok: gok(5, 39), zemin: 'linear-gradient(170deg,#0a3227,#0f1a40 18%,#2a2c68)', isik: '#f5c26b', baslik: 'Güne ezanla başla', resim: 'vakitler', alt: 'Taha ana ekranı: sıradaki vakit ve geri sayım', yazi: ['Bulunduğun yerin vakitleri kendiliğinden gelir. Vakit girince ezan okunur; istersen birkaç dakika önce haber verir.', 'Widget’ı ana ekrana koy, sıradaki vakti telefona her baktığında gör.'] },
  { ad: 'Öğle', gok: gok(43, 5), zemin: 'linear-gradient(170deg,#2a2c68,#0e4256 20%,#12586a)', isik: '#ffd27a', baslik: 'Birkaç sayfa Kur’an', resim: 'mushaf', alt: 'Mushaf sayfası, Fâtiha sûresi', yazi: ['Mushaf sayfalarını çevir, okunuşuna ve mealine bak. Harfleri yeni öğreniyorsan Elif-Bâ dersleri seni bekliyor.', 'Hatim planı kurarsan her gün kaç sayfa okuyacağını Taha söyler. Bir gün aksarsa kalanı günlere yeniden böler.'] },
  { ad: 'İkindi', gok: gok(63, 15), zemin: 'linear-gradient(170deg,#12586a,#4a3114 22%,#75501c)', isik: '#ffc05e', baslik: 'Hiç kılmadıysan, birlikte kılalım', resim: 'benimle-kil', alt: 'Benimle Kıl ekranı: akşam farzı, 3 rekat', yazi: ['Benimle Kıl, ne yapacağını ve ne okuyacağını adım adım gösterir. Erkek ve kadın kılınışı ayrıdır.', 'Acele yok, yargı yok. Akşamın üç rekat farzıyla başlayabilirsin.'] },
  { ad: 'Akşam', gok: gok(81, 39), zemin: 'linear-gradient(170deg,#75501c,#5a2230 24%,#84382f)', isik: '#ffc08a', baslik: 'Kandilini kendi kartınla kutla', resim: 'kart', alt: 'Kart tasarlama ekranı: Miraç Kandiliniz mübarek olsun', yazi: ['Taha kandili bir akşam önceden haber verir. Oruç tutmak isteyen sahura yetişir.', 'Cuma, kandil ve bayramlar için zemini seç, sözünü yaz, istersen fotoğrafını koy. Kartını WhatsApp’tan ya da hikâyenden paylaş.'] },
  { ad: 'Yatsı', gok: '<svg class="gok" viewBox="0 0 86 46" aria-hidden="true"><path d="M3 43Q43-34 83 43"/><circle cx="43" cy="26" r="7"/></svg>', zemin: 'linear-gradient(170deg,#84382f,#10153a 26%,#1a1f4a)', isik: '#f0cf8b', baslik: 'Günün nasıl geçti, bak', resim: 'rapor', alt: 'Raporum ekranı: aylık namaz takvimi', yazi: ['Kıldığın vakte dokun, işaretlensin. Kaza borcunu yaz, her gün birkaç namazla ne zaman biteceğini öğren.', 'Kayıtların telefonunda kalır. Kimse görmez, geliştirici bile.'] },
];

const SORULAR = [
  ['Taha ücretli mi?', 'Ezan, vakitler, bildirimler, Kur’an, kıble, dualar, Benimle Kıl, namaz takibi ve kart tasarlama ücretsizdir. İsteyen, planlama ve görünüm özellikleri için Premium alır.'],
  ['Vakitler Diyanet’le aynı mı?', 'Vakitler Diyanet’in hesaplama yöntemiyle bulunduğun yere göre hesaplanır. Arada bir iki dakika fark olabilir; tereddütte Diyanet takvimine bakmanı öneririz.'],
  ['İnternet olmadan çalışır mı?', 'Vakitler 30 gün için telefonda saklanır. Kur’an metni ve okunuşu da internetsiz açılır. Radyo, tilavet ve hava durumu için internet gerekir.'],
  ['Hangi telefonlarda çalışır?', 'Android telefonlarda. iPhone sürümü şu an yok.'],
  ['Konumumu neden istiyor?', 'Namaz vakitlerini ve kıbleyi bulunduğun yere göre göstermek için. İzin vermezsen vakitler İstanbul’a göre görünür. Ayrıntılar gizlilik politikasında yazıyor.'],
];

const kafa = (baslik, aciklama, yol) => `<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${baslik}</title><meta name="description" content="${aciklama}"><meta name="theme-color" content="#03120d">
<meta property="og:title" content="${baslik}"><meta property="og:description" content="${aciklama}"><meta property="og:type" content="website">
<meta property="og:image" content="${ayar.adres}varlik/paylas.png"><meta property="og:locale" content="tr_TR"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${yol}varlik/simge.png"><link rel="stylesheet" href="${yol}stil.css"></head>`;
const ust = (yol) => `<header class="ust"><div class="ic"><a class="marka" href="${yol || './'}"><img src="${yol}varlik/simge.png" alt="" width="42" height="42">Taha</a>
<nav aria-label="Sayfa"><a href="${yol}#gun">Neler var?</a> &emsp;<a href="${yol}#kandiller">Kandiller</a> &emsp;<a href="${yol}#ucret">Ücret</a></nav></div></header>`;
const alt = (yol) => `<div class="alt"><a href="${yol}gizlilik/">Gizlilik politikası</a><a href="https://github.com/Raxeyn/nur-ezan/issues">Bize yaz</a>${surum ? `<span>Son sürüm ${esc(surum.ad)}, ${surum.gun}</span>` : ''}</div>`;

const ana = `${kafa('Taha · Ezan ve namaz rehberi', 'Ezan vakitleri, Kur’an, kıble, namaz takibi ve adım adım namaz rehberi. Ücretsiz ve reklamsız.', '')}
<body>${ust('')}
<main>
<section class="giris"><div class="ic">
<div><h1>Beş vaktin yol arkadaşı</h1><p>Taha ezanı vaktinde duyurur, kıbleyi gösterir, Kur’an’da kaldığın yeri açar. Namazı hiç bilmiyorsan adım adım öğretir.</p>${cagri}</div>
<div class="sahne"><img class="cami" src="varlik/cami.webp" alt="" width="560" height="560">${telefon('takip', 'Taha namaz takibi ekranı', false)}</div>
</div></section>
<ol class="vakitler" id="gun">
${VAKITLER.map((v) => `<li class="bolum" style="--zemin:${v.zemin};--isik:${v.isik}"><div class="ic"><div><span class="vakit">${v.gok}${v.ad}</span><h2>${v.baslik}</h2>${v.yazi.map((y) => `<p>${y}</p>`).join('')}</div>${telefon(v.resim, v.alt)}</div></li>`).join('\n')}
</ol>
<section class="takvim" id="kandiller"><div class="ic"><div><h2>${[...new Set(gunler.map((g) => g.tarih.slice(0, 4)))].join(' ve ')} kandilleri ve bayramları</h2><p>Tarihler Diyanet’in ilan ettiği listeye göredir. Kandiller, yazan günün akşamı başlar.</p></div>
<ul class="gunler">${gunler.map((g) => `<li data-gun="${g.tarih}"><span>${esc(g.ad)}</span><time datetime="${g.tarih}">${uzun(g.tarih)}</time></li>`).join('')}</ul></div></section>
<section class="ucret" id="ucret"><div class="ic"><h2>İbadet ücretsiz, süsü isteğe bağlı</h2><p>Reklam hiç yok. Premium alanlar Taha’nın gelişmesine destek olur.</p>
<div class="iki"><div><h3>Herkese</h3><p class="fiyat">Ücretsiz</p><ul><li>Vakitler, ezan ve bildirimler</li><li>Kur’an, meal, okunuş ve Elif-Bâ</li><li>Kıble, dualar, zikirmatik ve radyo</li><li>Benimle Kıl</li><li>Namaz ve kaza takibi</li><li>Kart tasarlama</li></ul></div>
<div><h3>Premium</h3><p class="fiyat">Ayda 200 TL ya da bir kez 500 TL</p><ul><li>Raporum: aylık ve yıllık görünüm</li><li>Hatim planı ve kaza planı</li><li>On ana ekran görünümünün hepsi</li><li>Widget’ı kendine göre tasarlama</li><li>Özel kart zeminleri, imzasız kart</li></ul></div></div>
${play ? '' : '<p>Premium, uygulama Google Play’e çıkınca satın alınabilecek.</p>'}</div></section>
<section class="soru"><div class="ic"><h2>Merak edilenler</h2>${SORULAR.map(([s, c]) => `<details><summary>${s}</summary><p>${c}</p></details>`).join('')}</div></section>
</main>
<footer class="son"><div class="ic"><img src="varlik/cami.webp" alt="" width="190" height="190" loading="lazy"><h2>Bir sonraki vakitte görüşelim</h2>${cagri}${alt('')}</div></footer>
<script>
{
  const d = new Date(), p = (n) => String(n).padStart(2, '0'), bugun = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  let bulundu = false;
  for (const li of document.querySelectorAll('[data-gun]')) {
    if (li.dataset.gun < bugun) li.classList.add('gecti');
    else if (!bulundu) { bulundu = true; li.classList.add('sirada'); }
  }
}
</script>
</body></html>
`;

const satir = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/github\.com\/[\w/-]+/g, (m) => `<a href="https://${m}">${m}</a>`);
let liste = false;
const kapat = () => (liste ? ((liste = false), '</ul>') : '');
const politika =
  readFileSync(join(kok, 'GIZLILIK.md'), 'utf8')
    .split('\n')
    .map((l) => {
      if (l.startsWith('- ')) {
        const ac = liste ? '' : '<ul>';
        liste = true;
        return `${ac}<li>${satir(l.slice(2))}</li>`;
      }
      if (!l.trim()) return '';
      if (l.startsWith('# ')) return `${kapat()}<h1>Gizlilik politikası</h1>`;
      if (l.startsWith('## ')) return `${kapat()}<h2>${satir(l.slice(3))}</h2>`;
      return `${kapat()}<p>${satir(l)}</p>`;
    })
    .join('\n') + kapat();

mkdirSync(join(out, 'gizlilik'), { recursive: true });
cpSync(join(site, 'varlik'), join(out, 'varlik'), { recursive: true });
cpSync(join(site, 'stil.css'), join(out, 'stil.css'));
writeFileSync(join(out, 'index.html'), ana);
writeFileSync(join(out, 'gizlilik/index.html'), `${kafa('Gizlilik politikası · Taha', 'Taha uygulamasının gizlilik politikası', '../')}<body class="yazi">${ust('../')}<main>${politika}${alt('../')}</main></body></html>\n`);
writeFileSync(join(out, '.nojekyll'), '');
console.log(`Site hazır: ${gunler.length} dinî gün, sürüm ${surum?.ad ?? 'okunamadı'}`);
