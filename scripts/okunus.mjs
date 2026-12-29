/**
 * Kur'an'ın Türkçe harflerle okunuşunu harekeli Tanzil metninden üretir → data/kuran/okunus.json
 *   node scripts/okunus.mjs
 * Yazım, uygulamadaki namaz sureleriyle aynıdır (Diyanet usulü): ince harfte e/i/ü, kalın harfte a/ı/u, uzatmada â/î/û,
 * takılarda "Rabbi'l-âlemîn", "yevmi'd-dîn". Ayet sonunda durulur: "nesteîn(ü)" değil "neste'în".
 * İdgam ve iklab harf olarak yazılmaz ("min rabbihim"); bunlar tecvidle okunur.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FATHA = '\u064E', KASRA = '\u0650', DAMMA = '\u064F', FATHATAN = '\u064B', KASRATAN = '\u064D', DAMMATAN = '\u064C';
const SUKUN = '\u0652', SHADDA = '\u0651', DAGGER = '\u0670', HAMZA_ABOVE = '\u0654';
const SILENT = '\u06DF', STOP_ALIF = '\u06E0';
const CONS = { ب: 'b', ت: 't', ث: 's', ج: 'c', ح: 'h', خ: 'h', د: 'd', ذ: 'z', ر: 'r', ز: 'z', س: 's', ش: 'ş', ص: 's', ض: 'd', ط: 't', ظ: 'z', ع: "'", غ: 'ğ', ف: 'f', ق: 'k', ك: 'k', ل: 'l', م: 'm', ن: 'n', ه: 'h', و: 'v', ي: 'y', ى: 'y', ة: 't', ء: "'", أ: "'", إ: "'", ؤ: "'", ئ: "'" };
const HEAVY = new Set([...'صضطظقخغ']);
const GUTTURAL = new Set([...'حعر']);
const BASE = /[\u0621-\u063A\u0641-\u064A\u0671\u0640\u06E5\u06E6]/;
/** Sakıt işaretler: durak, secde, iklab mimi, med ve küçük harfler (okunuş yazımını etkilemez) */
const IGNORED = /[\u06D6-\u06DE\u06E1-\u06E4\u06E7-\u06ED\u0653\u0655]/g;

const LETTERS = {
  الم: 'Elif lâm mîm', المص: 'Elif lâm mîm sâd', الر: 'Elif lâm râ', المر: 'Elif lâm mîm râ', كهيعص: 'Kâf hâ yâ ayn sâd', طه: 'Tâ hâ', طسم: 'Tâ sîn mîm',
  طس: 'Tâ sîn', يس: 'Yâ sîn', ص: 'Sâd', حم: 'Hâ mîm', عسق: 'Ayn sîn kâf', ق: 'Kâf', ن: 'Nûn',
};

/** Yazı → sesler: { c: harf, d: şedde, v: a|i|u|'', L: uzun, tan: tenvin, wasl } */
function parse(word) {
  const out = [];
  // İmale (11:41) ve işmam işaretleri okunuş yazımında gösterilmez; 2:245 ve 7:69'daki sad, sin okunur
  const w = word
    .replace(/\u0640\u0650(\u0651?)\u06E7/g, 'ي\u0650$1').replace(/\u0640\u0651\u0650\u06E7/g, 'ي\u0651\u0650') // yuhyiye, veliyyiye
    .replace(/(\u0650)\u0640\u06E7/g, '$1ي') // İbrâhîm, nebiyyîn
    .replace(/\u0640\u06E8/g, 'ن\u0652') // nüncî
    .replace(/ر\u064E\u0670\u0654\u0652/, 'رَأ\u0652') // fe'ddâra'tüm
    .replace('\u0671لِ\u0671س', '\u0671ل\u0652إِس') // bi'se'l-ismü
    .replace(/^ءَا\u06EC/, 'ءَأ\u064E') // e'a'cemiyyün
    .replace(/ص(\u064E?|\u064F?)\u06DC/g, 'س$1').replace(/\u06EA/g, FATHA).replace(IGNORED, '');
  const last = () => out[out.length - 1];
  for (let i = 0; i < w.length; ) {
    const ch = w[i++];
    let m = '';
    while (i < w.length && !BASE.test(w[i])) m += w[i++];
    const has = (x) => m.includes(x);
    const p = last();
    if (has(HAMZA_ABOVE) && !'أؤئ'.includes(ch)) {
      // ـَٔ : tatvil ya da elif üstünde hemze
      push('ء', m);
      continue;
    }
    if (ch === '\u0640') {
      if (has(DAGGER) && p) p.L = true;
      continue;
    }
    if (ch === '\u06E5' || ch === '\u06E6') {
      if (p && !has(FATHA) && !has(SHADDA)) p.L = true;
      else push('ي', m);
      continue;
    }
    if (has(SILENT)) continue;
    if (ch === '\u0671') {
      out.push({ wasl: true, c: '', v: '' });
      continue;
    }
    if (ch === 'ا' || ch === 'آ') {
      if (has(STOP_ALIF)) { if (p) p.stopLong = true; }
      else if (m && /[\u064E\u064F\u0650]/.test(m)) push('ء', m);
      else if (p && p.v === 'a' && !p.tan) p.L = true;
      continue;
    }
    const vowel = /[\u064B-\u0650]/.test(m);
    if ('ويى'.includes(ch) && !vowel && !has(SHADDA) && !has(SUKUN)) {
      if (has(DAGGER)) { if (p) p.L = true; continue; }
      if (p && !p.tan) {
        if ((ch === 'و' && p.v === 'u') || (ch !== 'و' && p.v === 'i') || (ch === 'ى' && p.v === 'a')) { p.L = true; continue; }
      } else if (p?.tan) continue;
    }
    push(ch, m);
  }
  function push(c, m) {
    const tan = m.includes(FATHATAN) ? 'a' : m.includes(KASRATAN) ? 'i' : m.includes(DAMMATAN) ? 'u' : '';
    const v = tan || (m.includes(FATHA) ? 'a' : m.includes(KASRA) ? 'i' : m.includes(DAMMA) ? 'u' : '');
    out.push({ c, d: m.includes(SHADDA), v, tan: !!tan, L: m.includes(DAGGER) && !tan, s: m.includes(SUKUN) });
  }
  return out;
}

const bareWord = (w) => w.replace(/[^\u0621-\u063A\u0641-\u064A\u0671]/g, '').replace(/[\u0671أإآ]/g, 'ا').replace(/\u0640/g, '');
/** Lafzatullah: Allah, lillâh, billâh, Allahümme… (leheb ve lehv değil) */
const isAllah = (w) => /^(?:[وفبتء]|ءا|ا)*ل?لله(?:م)?$/.test(bareWord(w).replace(/^([وفبتء]*)الله/, '$1لله'));

/** "وَ" bağlaç mı, kelimenin kendi harfi mi? */
const ROOT_W = new RegExp(
  `^و${FATHA}(?:ع${FATHA}د(?!${SUKUN}[لو]|${FATHA}س|${DAMMA})(?![\\u064B-\\u0650]?${SHADDA})|ج${FATHA}د(?![\\u064B-\\u0650]?${SHADDA})|ق${FATHA}ع(?!${FATHA}د)|ق${FATHA}ب${FATHA}$|س${KASRA}ع|س${FATHA}ط|س${FATHA}ق${FATHA}$|ر${FATHA}ا\u0653ء|ر${FATHA}ق(?![\\u064B-\\u0650]?${SHADDA})|ر${FATHA}د(?![\\u064B-\\u0650]?${SHADDA})|ز${FATHA}ر${FATHA}$|ز${KASRA}ير|ز${FATHA}ن|ب${FATHA}ال|ب${KASRA}يل|د${DAMMA}ود|د${FATHA}ع${FATHA}|ر${KASRA}ث|ر${KASRA}يد|ص${KASRA}ي|ج${FATHA}ب${FATHA}ت|ج${KASRA}ل|ج${KASRA}يه|ض${FATHA}ع|ه${FATHA}ب${FATHA}|ه${FATHA}ن|ه${KASRA}ن|س${KASRA}يل|ك${FATHA}ز|ك${KASRA}يل|ط${FATHA}ر|ح${KASRA}يد|ق${DAMMA}ود|ق${FATHA}ار|ق${FATHA}ى|ع${KASRA}يد|ل${KASRA}يد|ل${KASRA}يج|ل${KASRA}[ىي\u0640](?!${FATHA})\\S{0,1}${SHADDA}|ل${FATHA}\u0640${DAGGER}ي${FATHA}ت|ل${FATHA}د(?!${FATHA}[يا\u0649]|.?${SHADDA})|ف${FATHA}ا[ةت])`,
);
function splitVe(w) {
  if (!w.startsWith('و' + FATHA) || w.length < 4) return null;
  const rest = w.slice(2);
  // Emir lâmı: velyektüb. "Ve's'elû" ise bağlaçtır, elifi yazılmaz
  if (/^ل\u0652[يت]/.test(rest)) return null;
  if (/^س\u0652\u0640\u064E\u0654ل/.test(rest)) return '\u0671' + rest;
  if (rest[0] === DAGGER || rest[0] === 'ا' || rest[0] === '\u0640') return null;
  const marks = rest.slice(1).match(/^[^\u0621-\u064A\u0671]*/)[0];
  if (rest[0] !== '\u0671') {
    if (marks.includes(SHADDA)) return null;
    if (marks.includes(SUKUN) && rest[0] !== 'ل' && rest[0] !== 'أ') return null;
  }
  return ROOT_W.test(w) ? null : rest;
}

const PLAIN = { a: 'a', e: 'a', â: 'a', ı: 'i', i: 'i', î: 'i', u: 'u', ü: 'u', û: 'u' };
const LONG = { a: 'â', i: 'î', u: 'û' };
function vowel(u, next, first) {
  if (u.L) return LONG[u.v];
  if (u.v === 'i') return HEAVY.has(u.c) ? 'ı' : 'i';
  if (u.v === 'u') return HEAVY.has(u.c) || GUTTURAL.has(u.c) ? 'u' : 'ü';
  if (HEAVY.has(u.c) || GUTTURAL.has(u.c)) return 'a';
  if (next?.c && !u.tan) {
    const closes = !next.v;
    if (closes && (HEAVY.has(next.c) || next.c === 'ع' || next.c === 'ح')) return 'a';
    if (!closes && 'صضطظق'.includes(next.c) && !(next.v === 'u' && next.L) && !(first && 'وفبلكيت'.includes(u.c)) && u.c !== 'أ') return 'a';
    if (next.d && 'صضطظق'.includes(next.c)) return 'a';
  }
  return 'e';
}

/** Kelimenin sesleri → yazı. stop: ayet sonu */
function write(units, { stop = false, allah = false, from = 0 } = {}) {
  let s = '';
  for (let i = from; i < units.length; i++) {
    const u = units[i];
    if (u.wasl) continue;
    const next = units.slice(i + 1).find((x) => !x.wasl);
    const lastUnit = i === units.length - 1;
    // Yazılıp okunmayan harf: işaretsiz harf, sonraki şeddeliye katılır
    if (!u.v && !u.s && next?.d && i > from - 1 && !(lastUnit)) {
      if (!(allah && u.c === 'ل')) continue;
      continue;
    }
    let c = CONS[u.c] ?? '';
    if (c === "'" && s === '' && i === from) c = '';
    // Hemze iki farklı ünlü arasında yazılmaz: câe, ülâike, yevmeizin (ayn her zaman yazılır)
    if (c === "'" && u.c !== 'ع' && !u.d && u.v && /[aeıiuüâîû]$/.test(s) && PLAIN[s.at(-1)] !== PLAIN[vowel(u, next, false)]) c = '';
    if (u.d && i > 0 && c !== "'" && !(i === from && s === '' && from === 0)) c += c;
    if (stop && lastUnit) {
      if (u.c === 'ة') { s += 'h'; continue; }
      if (u.tan) { s += c + (u.v === 'a' ? 'â' : ''); continue; }
      if (u.L && !(u.c === 'ه' && u.small)) { s += c + LONG[u.v]; continue; }
      if (u.stopLong) { s += c + 'â'; continue; }
      s += c;
      continue;
    }
    s += c;
    if (u.v) s += (allah && u.c === 'ل' && u.v === 'a' ? 'â' : vowel(u, next, i === 0)) + (u.tan ? 'n' : '');
  }
  return s;
}

/** Vasıldan önce uzun ünlü kısalır: fî + el → fi'l, ale'l, aksa'l */
function shorten(s, u) {
  const heavy = HEAVY.has(u?.c);
  return s.replace(/â$/, heavy || GUTTURAL.has(u?.c) ? 'a' : 'e').replace(/î$/, heavy ? 'ı' : 'i').replace(/û$/, heavy || GUTTURAL.has(u?.c) ? 'u' : 'ü');
}
const cap = (s) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);

export function okunus(text) {
  const words = [];
  for (const w of text.replace(/\uFEFF/g, '').split(' ')) {
    if (!/[\u0621-\u064A]/.test(w)) continue;
    const key = bareWord(w);
    if (LETTERS[key] && !/[\u064B-\u0652]/.test(w)) { words.push({ fixed: LETTERS[key] }); continue; }
    const rest = splitVe(w);
    // "yâ" seslenişi ayrı yazılır: yâ eyyühe'l…, ve yâ kavmi
    const ya = (x) => (/^ي\u064E\u0640\u0670\u0653?[^\u06D6-\u06DC]{3,}/.test(x) && !/^ي\u064E\u0640\u0670\u0653?(?:ل\u064E\u064A\u0652ت$)/.test(x) ? [x.match(/^ي\u064E\u0640\u0670\u0653?/)[0], x.slice(x.match(/^ي\u064E\u0640\u0670\u0653?/)[0].length)] : [x]).map((y) => ({ w: y }));
    if (rest) words.push({ w: 'و' + FATHA }, ...ya(rest));
    else words.push(...ya(w));
  }
  let out = '';
  let prev = null;
  words.forEach((x, i) => {
    const stop = i === words.length - 1;
    if (x.fixed) { out += (out ? ' ' : '') + (out ? x.fixed.toLocaleLowerCase('tr-TR') : x.fixed); return; }
    const units = parse(x.w);
    // Zamir hâsı: ۥ ۦ uzatması durunca düşer
    if (/ه[\u064F\u0650][\u06E5\u06E6]/.test(x.w)) units[units.length - 1].small = true;
    const allah = isAllah(x.w);
    const wi = units.findIndex((u) => u.wasl);
    if (wi === -1) { out += (out ? ' ' : '') + write(units, { stop, allah }); prev = units.at(-1); return; }
    // Vasıl hemzesinden önceki kısım (fe, bi, ke… ya da önceki kelime)
    const head = wi > 0 ? write(units.slice(0, wi)) : '';
    const tail = units.slice(wi + 1);
    const body = joinWasl(tail, allah, stop, x.w);
    if (head) out += (out ? ' ' : '') + glue(head, body, units[wi - 1]);
    else if (!out) out = body.start;
    else out = glue(out, body, prev);
    prev = units.at(-1);
  });
  return cap(out.replace(/''+/g, "'").replace(/'/g, '’'));
}

function glue(prev, body, u) {
  let p = shorten(prev, u);
  // Tenvin ve vasıl hemzesi: araya "i" girer (nûhuni'bnehû)
  if (u?.tan) p += 'i';
  if (body.allah) return p.replace(/e$/, 'a') + body.text;
  return /[aeıiuüâîû]$/.test(p) ? `${p}'${body.text}` : `${p} ${body.start.toLocaleLowerCase('tr-TR')}`;
}

function joinWasl(tail, allah, stop, w) {
  if (allah) {
    const t = write([{ c: '', v: '' }, ...tail], { stop, allah, from: 1 });
    return { text: t, start: 'A' + t, allah: true };
  }
  const [a, b] = tail;
  // Elif-lam takısı: ٱلْ (kamerî), ٱل + şeddeli (şemsî), ٱلَّ (ellezî)
// Lâmdan sonra ت gelirse kelimenin kendi lâmıdır: iltekâ, fe'ltemisû (takıda ت şeddeli olurdu)
  const article = a.c === 'ل' && ((a.s && b?.c !== 'ت') || (!a.v && !a.s && b?.d) || (a.d && a.v));
  if (article) {
    const rest = a.d ? tail : tail.slice(1);
    const sun = a.d ? 'l' : !a.s ? CONS[rest[0].c] : 'l';
    const body = write(rest.map((u, i) => (i === 0 ? { ...u, d: false } : u)), { stop });
    return { text: `${sun}-${body}`, start: a.d || a.s ? `El${/^[aeıiuüâîû]/.test(body) ? '-' : ''}${body}` : `E${sun}-${body}` };
  }
  const t = write([{ c: '', v: '' }, ...tail], { stop, from: 1 });
  const third = a.d || a.v ? a : b;
  const kind = third?.v === 'u' && !/^\S*\u0671(?:مْش|قْض|ئْت|بْن|بْت|مْر|سْم)/.test(w) ? (HEAVY.has(a.c) || GUTTURAL.has(a.c) ? 'u' : 'ü') : 'i';
  return { text: t, start: kind + t };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = (f) => new URL(`../data/kuran/${f}`, import.meta.url);
  const { sureler } = JSON.parse(readFileSync(file('metin.json'), 'utf8'));
  writeFileSync(file('okunus.json'), JSON.stringify(sureler.map((s) => s.map(okunus))));
}
