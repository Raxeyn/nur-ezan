/**
 * Taha tanıtım sitesini üretir: node site/uret.mjs <çıktı klasörü>
 * Kendiliğinden güncellenenler: sürüm (GitHub), gizlilik politikası (GIZLILIK.md), hizmet şartları (SARTLAR.md), kandil ve bayramlar (data/diniGunler.ts),
 * günün ayeti ve hadisi (data/ayetler.ts, data/hadisler.ts).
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

const telefon = (resim, alt) => `<div class="telefon"><img src="varlik/${resim}.webp" width="720" height="1280" alt="${esc(alt)}" loading="lazy"></div>`;

const metinler = (dosya) => {
  const l = [...readFileSync(join(kok, dosya), 'utf8').matchAll(/\{ arabic: '([^']+)', meaning: '([^']+)', ref: '([^']+)' \}/g)].map(([, a, m, r]) => ({ a, m, r }));
  if (!l.length) throw new Error(`${dosya} okunamadı`);
  return l;
};
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const sehirler = JSON.parse(readFileSync(join(site, 'sehirler.json'), 'utf8'));

const EKRANLAR = [
  ['vakitler', 'Sıradaki vakit ve geri sayım'],
  ['takip', 'Namaz takibi'],
  ['benimle-kil', 'Adım adım namaz'],
  ['mushaf', 'Mushaf sayfaları'],
  ['kart', 'Kart tasarlama'],
  ['gorunumler', 'Ana ekran görünümleri'],
  ['hatim', 'Hatim planı'],
  ['rapor', 'Aylık rapor'],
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
<link rel="icon" href="${yol}varlik/simge.png"><link rel="stylesheet" href="${yol}stil.css">
<script>try{const t=JSON.parse(localStorage.getItem('taha-tema'));if(t)document.documentElement.dataset.tema=t}catch{}</script></head>`;
const ust = (yol, tema) => `<header class="ust"><div class="ic"><a class="marka" href="${yol || './'}"><img src="${yol}varlik/simge.png" alt="" width="42" height="42">Taha</a>
<nav aria-label="Sayfa"><a href="${yol}#ozellikler">Özellikler</a><a href="${yol}#ekranlar">Ekranlar</a><a href="${yol}#kandiller">Kandiller</a><a href="${yol}#ucret">Ücret</a></nav>${tema ? '<button class="tema" id="tema" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg></button>' : ''}</div></header>`;
const alt = (yol) => `<div class="alt"><a href="${yol}gizlilik/">Gizlilik politikası</a><a href="${yol}sartlar/">Hizmet şartları</a><a href="https://github.com/Raxeyn/nur-ezan/issues">Bize yaz</a>${surum ? `<span>Son sürüm ${esc(surum.ad)}, ${surum.gun}</span>` : ''}</div>`;

const ana = `${kafa('Taha · Ezan ve namaz rehberi', 'Ezan vakitleri, Kur’an, kıble, namaz takibi ve adım adım namaz rehberi. Ücretsiz ve reklamsız.', '')}
<body>${ust('', true)}
<main>
<section class="giris"><div class="ic">
<div><h1>Beş vaktin yol arkadaşı</h1><p>Taha ezanı vaktinde duyurur, kıbleyi gösterir, Kur’an’da kaldığın yeri açar. Namazı hiç bilmiyorsan adım adım öğretir.</p>${cagri}</div>
<div class="canli" id="canli" data-vakit="yatsi">
<label class="sehir"><span class="gizli">Şehir</span><select id="sehir"></select></label>
<p class="ust-yazi">Sıradaki vakit</p><p class="ad" id="ad" aria-live="polite">Vakitler geliyor</p><p class="kalan" id="kalan" role="timer">--:--:--</p>
<div class="yol"><i id="ilerleme"></i></div><div id="durum"></div>
<ol id="liste">${['İmsak', 'Güneş', 'Öğle', 'İkindi', 'Akşam', 'Yatsı'].map((v) => `<li><span>${v}</span><b>--:--</b></li>`).join('')}</ol>
<img src="varlik/cami.webp" alt="" width="190" height="190"></div>
</div></section>

<section class="gunluk"><div class="ic">
${[['ayet', 'Günün ayeti'], ['hadis', 'Günün hadisi']].map(([id, b]) => `<article id="${id}"><h2>${b}</h2><p lang="ar" dir="rtl"></p><blockquote></blockquote><footer><cite></cite><button type="button">Paylaş</button></footer></article>`).join('')}
</div></section>

<section class="ozellik" id="ozellikler"><div class="ic"><h2>Gününe eşlik eden her şey</h2>
<div class="izgara">
<article class="k-kil"><div><h3>Hiç kılmadıysan, birlikte kılalım</h3><p>Benimle Kıl ne yapacağını ve ne okuyacağını adım adım gösterir. Erkek ve kadın kılınışı ayrıdır. Acele yok, yargı yok.</p></div>${telefon('benimle-kil', 'Benimle Kıl ekranı')}</article>
<article class="k-kandil"><h3>Kandili kaçırma</h3><p>Bir akşam önceden haber gelir, oruç tutmak isteyen sahura yetişir.</p><div class="bildirim"><img src="varlik/simge.png" alt="" width="38" height="38"><div><b>Yarın Miraç Kandili</b><span>Oruç tutmak isterseniz bu gece sahura kalkabilirsiniz.</span></div></div></article>
<article class="k-tema"><strong>34</strong><h3>renk teması</h3><p>On farklı ana ekran görünümüyle birlikte.</p></article>
<article class="k-kart"><img src="varlik/ornek-kart.webp" width="760" height="758" alt="Taha ile hazırlanmış Miraç Kandili kartı" loading="lazy"><div><h3>Kendi kartını tasarla</h3><p>Cuma, kandil ve bayramlar için zemini seç, sözünü yaz, istersen fotoğrafını koy. WhatsApp’tan ya da hikâyenden gönder.</p></div></article>
<article class="k-kuran"><p lang="ar" dir="rtl" aria-hidden="true">ٱقْرَأْ</p><h3>Kur’an her an yanında</h3><p>Mushaf sayfaları, okunuş, meal ve sıfırdan başlayanlar için Elif-Bâ dersleri.</p></article>
<article class="k-gizli"><h3>Kaydın sende kalır</h3><p>Namaz ve kaza takibin yalnızca telefonunda durur. Üyelik yok, reklam yok.</p></article>
</div></div></section>

<section class="ekranlar" id="ekranlar"><div class="ic bas"><h2>İçinden görüntüler</h2><div class="oklar"><button type="button" id="geri" aria-label="Önceki ekran">‹</button><button type="button" id="ileri" aria-label="Sonraki ekran">›</button></div></div>
<ul id="serit" tabindex="0" aria-label="Uygulama ekranları">${EKRANLAR.map(([r, y]) => `<li>${telefon(r, y)}<span>${y}</span></li>`).join('')}</ul></section>

<section class="takvim" id="kandiller"><div class="ic"><div><h2>${[...new Set(gunler.map((g) => g.tarih.slice(0, 4)))].join(' ve ')} kandilleri ve bayramları</h2><p>Tarihler Diyanet’in ilan ettiği listeye göredir. Kandiller, yazan günün akşamı başlar.</p></div>
<ul class="gunler">${gunler.map((g) => `<li data-gun="${g.tarih}"><span>${esc(g.ad)}</span><time datetime="${g.tarih}">${uzun(g.tarih)}</time></li>`).join('')}</ul></div></section>
<section class="ucret" id="ucret"><div class="ic"><h2>İbadet ücretsiz, süsü isteğe bağlı</h2><p>Reklam hiç yok. Premium alanlar Taha’nın gelişmesine destek olur.</p>
<div class="iki"><div><h3>Herkese</h3><p class="fiyat">Ücretsiz</p><ul><li>Vakitler, ezan ve bildirimler</li><li>Kur’an, meal, okunuş ve Elif-Bâ</li><li>Kıble, dualar, zikirmatik ve radyo</li><li>Benimle Kıl</li><li>Namaz ve kaza takibi</li><li>Kart tasarlama</li></ul></div>
<div><h3>Premium</h3><p class="fiyat">Ayda 200 TL ya da bir kez 500 TL</p><ul><li>Raporum: aylık ve yıllık görünüm</li><li>Hatim planı ve kaza planı</li><li>On ana ekran görünümünün hepsi</li><li>Widget’ı kendine göre tasarlama</li><li>Özel kart zeminleri, imzasız kart</li></ul></div></div>
${play ? '' : '<p>Premium, uygulama Google Play’e çıkınca satın alınabilecek.</p>'}</div></section>
<section class="soru"><div class="ic"><h2>Merak edilenler</h2>${SORULAR.map(([s, c]) => `<details><summary>${s}</summary><p>${c}</p></details>`).join('')}</div></section>
</main>
<footer class="son"><div class="ic"><img src="varlik/cami.webp" alt="" width="190" height="190" loading="lazy"><h2>Bir sonraki vakitte görüşelim</h2>${cagri}${alt('')}</div></footer>
<script type="application/json" id="sehir-veri">${json(sehirler)}</script>
<script type="application/json" id="gunluk-veri">${json({ ayet: metinler('data/ayetler.ts'), hadis: metinler('data/hadisler.ts') })}</script>
<script src="canli.js"></script>
</body></html>
`;

const satir = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(?:tahaezan\.)?github\.(?:com|io)\/[\w/-]+/g, (m) => `<a href="https://${m}">${m}</a>`);
function belge(dosya, baslik) {
  let liste = false;
  const kapat = () => (liste ? ((liste = false), '</ul>') : '');
  const govde = readFileSync(join(kok, dosya), 'utf8')
    .split('\n')
    .map((l) => {
      if (l.startsWith('- ')) {
        const ac = liste ? '' : '<ul>';
        liste = true;
        return `${ac}<li>${satir(l.slice(2))}</li>`;
      }
      if (!l.trim()) return '';
      if (l.startsWith('# ')) return `${kapat()}<h1>${baslik}</h1>`;
      if (l.startsWith('## ')) return `${kapat()}<h2>${satir(l.slice(3))}</h2>`;
      return `${kapat()}<p>${satir(l)}</p>`;
    })
    .join('\n');
  return govde + kapat();
}
const BELGELER = [
  ['gizlilik', 'Gizlilik politikası', 'Taha uygulamasının gizlilik politikası', belge('GIZLILIK.md', 'Gizlilik politikası') + '<h2>Bu web sitesi</h2><ul><li>Çerez, reklam ve ziyaretçi takibi yoktur.</li><li>Vakitleri göstermek için seçtiğin şehrin koordinatı AlAdhan servisine gönderilir; kendi konumun istenmez. Seçtiğin şehir ve görünüm yalnızca tarayıcında saklanır.</li></ul>'],
  ['sartlar', 'Hizmet şartları', 'Taha uygulamasının hizmet şartları', belge('SARTLAR.md', 'Hizmet şartları')],
];

mkdirSync(out, { recursive: true });
cpSync(join(site, 'varlik'), join(out, 'varlik'), { recursive: true });
for (const d of ['stil.css', 'canli.js']) cpSync(join(site, d), join(out, d));
writeFileSync(join(out, 'index.html'), ana);
for (const [yol, baslik, aciklama, icerik] of BELGELER) {
  mkdirSync(join(out, yol), { recursive: true });
  writeFileSync(join(out, yol, 'index.html'), `${kafa(`${baslik} · Taha`, aciklama, '../')}<body class="yazi">${ust('../')}<main>${icerik}${alt('../')}</main></body></html>
`);
}
writeFileSync(join(out, '.nojekyll'), '');
console.log(`Site hazır: ${gunler.length} dinî gün, sürüm ${surum?.ad ?? 'okunamadı'}`);
