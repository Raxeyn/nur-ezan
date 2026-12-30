{
  const $ = (id) => document.getElementById(id);
  const oku = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const yaz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const iki = (n) => String(n).padStart(2, '0');

  // ——— Açık / koyu görünüm ———
  const kok = document.documentElement;
  const koyuMu = () => (kok.dataset.tema ?? (matchMedia('(prefers-color-scheme:dark)').matches ? 'koyu' : 'acik')) === 'koyu';
  const temaYazi = () => $('tema').setAttribute('aria-label', koyuMu() ? 'Açık görünüme geç' : 'Koyu görünüme geç');
  $('tema').addEventListener('click', () => { kok.dataset.tema = koyuMu() ? 'acik' : 'koyu'; yaz('taha-tema', kok.dataset.tema); temaYazi(); });
  temaYazi();

  // ——— Telefondaki canlı vakitler (Türkiye saati) ———
  const SEHIR = JSON.parse($('sehir-veri').textContent);
  const VAKIT = [['Fajr', 'İmsak', 'imsak'], ['Sunrise', 'Güneş', 'ogle'], ['Dhuhr', 'Öğle', 'ogle'], ['Asr', 'İkindi', 'ikindi'], ['Maghrib', 'Akşam', 'aksam'], ['Isha', 'Yatsı', 'yatsi']];
  const TR = 3 * 3600e3; // Türkiye yıl boyunca UTC+3
  const gunOf = (ms) => new Date(ms + TR).toISOString().slice(0, 10);
  const sec = $('sehir');
  sec.innerHTML = SEHIR.map(([ad], i) => `<option value="${i}">${ad}</option>`).join('');
  sec.value = String(Math.max(0, SEHIR.findIndex(([ad]) => ad === (oku('taha-sehir') ?? 'İstanbul'))));
  let gunler = [], istek = 0;

  const getir = async (gun, [ad, lat, lon]) => {
    const anahtar = `taha-vakit-${gun}-${ad}`, eski = oku(anahtar);
    if (eski) return eski;
    const [y, a, g] = gun.split('-');
    const r = await fetch(`https://api.aladhan.com/v1/timings/${g}-${a}-${y}?latitude=${lat}&longitude=${lon}&method=13&timezonestring=Europe/Istanbul`);
    if (!r.ok) throw new Error(r.status);
    const { data } = await r.json();
    const yeni = { gun, t: VAKIT.map(([k]) => data.timings[k].slice(0, 5)) };
    try { for (const k of Object.keys(localStorage)) if (k.startsWith('taha-vakit-') && k.slice(11, 21) < gunOf(Date.now())) localStorage.removeItem(k); } catch {}
    yaz(anahtar, yeni);
    return yeni;
  };
  const an = (gun, saat) => Date.parse(`${gun}T${saat}:00+03:00`);

  const ciz = () => {
    if (!gunler.length) return;
    const simdi = Date.now(), bugun = gunler[0];
    const hepsi = gunler.flatMap((g) => g.t.map((s, i) => ({ i, at: an(g.gun, s), s })));
    const sira = hepsi.find((v) => v.at > simdi);
    if (!sira || gunOf(simdi) !== bugun.gun) { yukle(); return; }
    const once = hepsi[hepsi.indexOf(sira) - 1];
    const kalan = Math.ceil((sira.at - simdi) / 1000);
    $('ad').textContent = `${VAKIT[sira.i][1]} ${sira.s}`;
    $('kalan').textContent = `${iki(Math.floor(kalan / 3600))}:${iki(Math.floor(kalan / 60) % 60)}:${iki(kalan % 60)}`;
    $('canli').dataset.vakit = once ? VAKIT[once.i][2] : 'yatsi';
    // Geçen süre: önceki vakitten sıradakine
    const bas = once ? once.at : an(bugun.gun, '00:00');
    $('ilerleme').style.width = `${Math.min(100, ((simdi - bas) / (sira.at - bas)) * 100)}%`;
    const satir = [...$('liste').children];
    satir.forEach((li, i) => li.classList.toggle('sirada', sira.i === i));
  };
  const yukle = async () => {
    const no = ++istek, s = SEHIR[sec.value], bugun = gunOf(Date.now());
    gunler = [];
    $('durum').textContent = '';
    $('ad').textContent = 'Vakitler geliyor';
    $('kalan').textContent = '--:--:--';
    try {
      const g = await Promise.all([getir(bugun, s), getir(gunOf(Date.now() + 864e5), s)]);
      if (no !== istek) return;
      $('liste').innerHTML = VAKIT.map(([, ad], i) => `<li><span>${ad}</span><b>${g[0].t[i]}</b></li>`).join('');
      gunler = g;
      ciz();
    } catch {
      if (no !== istek) return;
      $('ad').textContent = 'Vakitler alınamadı';
      $('durum').innerHTML = '<button type="button" id="tekrar">Tekrar dene</button>';
      $('tekrar').addEventListener('click', yukle);
    }
  };
  sec.addEventListener('change', () => { yaz('taha-sehir', SEHIR[sec.value][0]); yukle(); });
  yukle();
  setInterval(ciz, 1000);

  // ——— Günün ayeti ve hadisi: uygulamadakiyle aynı sırayla değişir ———
  const { ayet, hadis } = JSON.parse($('gunluk-veri').textContent);
  const d = new Date(), gunNo = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  for (const [id, liste] of [['ayet', ayet], ['hadis', hadis]]) {
    const o = liste[gunNo % liste.length], kutu = $(id);
    kutu.querySelector('[lang=ar]').textContent = o.a;
    kutu.querySelector('blockquote').textContent = o.m;
    kutu.querySelector('cite').textContent = o.r;
    const dugme = kutu.querySelector('button');
    dugme.addEventListener('click', async () => {
      const text = `${o.m}\n(${o.r})\n\n${location.origin + location.pathname}`;
      try {
        if (navigator.share) return void (await navigator.share({ text }));
        await navigator.clipboard.writeText(text);
        dugme.textContent = 'Kopyalandı';
        setTimeout(() => (dugme.textContent = 'Paylaş'), 2000);
      } catch {}
    });
  }

  // ——— Ekran galerisi ———
  const serit = $('serit');
  const kay = (y) => serit.scrollBy({ left: y * (serit.firstElementChild.offsetWidth + 24), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  $('geri').addEventListener('click', () => kay(-1));
  $('ileri').addEventListener('click', () => kay(1));

  // ——— Sıradaki kandil ———
  const bugun = gunOf(Date.now());
  const li = [...document.querySelectorAll('[data-gun]')];
  li.forEach((x) => x.dataset.gun < bugun && x.classList.add('gecti'));
  li.find((x) => x.dataset.gun >= bugun)?.classList.add('sirada');
}
