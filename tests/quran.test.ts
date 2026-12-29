// @ts-expect-error Node modülü: yalnızca testte kullanılır, uygulama tiplerine eklenmez
import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import { formsOf, LESSONS, LETTERS, ruleSample } from '@/data/elifba';
import metin from '@/data/kuran/metin.json';
import okunusData from '@/data/kuran/okunus.json';
import { SECDE } from '@/data/kuran/yerler';
import { makeQuiz } from '@/services/elifbaQuiz';
import { AYAH_COUNT, ayahAudio, ayahId, ayahText, basmalaOf, fetchMeal, juzOf, juzStart, PAGE_COUNT, pageGroups, pageOf, pageStart, parseRef, refOf, searchQuran, SURAHS, surahReading, surahText } from '@/services/quranService';
import { ayahMark, bare } from '@/services/quranText';
import { okunus } from '../scripts/okunus.mjs';
import { PRAYER_ORDER } from '@/constants/prayers';
import { TAHA, TAHA_STOPS, tahaStop } from '@/data/taha';
import { normalizeSettings } from '@/services/settings';
import { files } from './stubs/file-system';

test('Kur’an metni Tanzil’den alındığı gibi: 114 sure, 6236 ayet, içerik özeti değişmedi', () => {
  expect(SURAHS.map((s) => surahText(s.number).length)).toEqual(SURAHS.map((s) => s.numberOfAyahs));
  expect(SURAHS.reduce((n, s) => n + s.numberOfAyahs, 0)).toBe(AYAH_COUNT);
  // Bu özet değişirse metin değişmiş demektir: metin elle düzeltilmez, yalnızca Tanzil'den yeniden alınır
  expect(createHash('sha256').update(JSON.stringify([metin.besmele, metin.sureler])).digest('hex')).toBe('b352b088c7564577958072b5c665a0050dbecee6037aa30ed7e2c377aa139fdc');
  expect([basmalaOf(1), basmalaOf(9)]).toEqual([null, null]);
  expect(SURAHS.filter((s) => basmalaOf(s.number)).length).toBe(112);
});

test('sıra, sayfa ve cüz dönüşümleri', () => {
  for (let id = 1; id <= AYAH_COUNT; id++) expect(ayahId(refOf(id))).toBe(id);
  expect(refOf(AYAH_COUNT)).toEqual({ surah: 114, ayah: 6 });
  expect([pageOf({ surah: 2, ayah: 255 }), juzOf({ surah: 2, ayah: 255 })]).toEqual([42, 3]);
  expect(pageOf({ surah: 36, ayah: 1 })).toBe(440);
  expect(juzStart(30)).toEqual({ surah: 78, ayah: 1 });
  expect(pageStart(604)).toEqual({ surah: 112, ayah: 1 });
  expect(Array.from({ length: PAGE_COUNT }, (_, i) => pageGroups(i + 1).reduce((n, g) => n + g.ayahs.length, 0)).reduce((a, b) => a + b)).toBe(AYAH_COUNT);
  expect(ayahAudio({ surah: 2, ayah: 255 })).toMatch(/\/262\.mp3$/);
  // Secde yerleri metindeki işaretle aynı
  expect(SURAHS.flatMap((s) => surahText(s.number).flatMap((t, i) => (t.includes('۩') ? [ayahId({ surah: s.number, ayah: i + 1 })] : [])))).toEqual(SECDE);
});

test('ayet adresi ve arama', async () => {
  expect(parseRef('2:255')).toEqual({ surah: 2, ayah: 255 });
  expect(parseRef('Âl-i İmran 5')).toEqual({ surah: 3, ayah: 5 });
  expect(parseRef('yasin 9')).toEqual({ surah: 36, ayah: 9 });
  expect(parseRef('fatiha 8')).toBeNull();
  // Uzatma elifi klavyede yazılsa da yazılmasa da bulunur
  expect((await searchQuran('العالمين'))[0]).toEqual({ surah: 1, ayah: 2 });
  expect((await searchQuran('العلمين'))[0]).toEqual({ surah: 1, ayah: 2 });
  expect((await searchQuran('مدهامتان')).map((h) => [h.surah, h.ayah])).toEqual([[55, 64]]);
});

test('önceki sürümün sakladığı meal internetsiz kullanılır', async () => {
  files.set('doc/kuran/112.json', JSON.stringify({ ayahs: [1, 2, 3, 4].map((n) => ({ turkish: `De ki ${n}` })) }));
  expect(await fetchMeal(112)).toHaveLength(4);
  expect(await searchQuran('de ki 3')).toEqual([{ surah: 112, ayah: 3, meal: 'De ki 3' }]);
});

test('Elif-Bâ: 28 harf, örnek ayetler harfi içeriyor, kural örnekleri ayetten', () => {
  expect(LETTERS).toHaveLength(28);
  expect(LETTERS.filter((l) => l.bitismez).map((l) => l.ad)).toEqual(['Elif', 'Dal', 'Zel', 'Ra', 'Ze', 'Vav']);
  for (const l of LETTERS) expect(bare(ayahText(l.ayet)).includes(l.ar), l.ad).toBe(true);
  expect(formsOf(LETTERS[1]).map((f) => f.ar)).toEqual(['ب', 'بـ', 'ـبـ', 'ـب']);
  const ids = LESSONS.flatMap((l) => (l.kind === 'cells' ? l.cells.map((c) => c.id) : []));
  expect(new Set(ids).size).toBe(ids.length);
  // Nun/tenvin kuralları: örnekte nundan sonraki harf, kuralın harflerinden biridir
  const nun = LESSONS.find((l) => l.id === 'tecvid-nun');
  if (nun?.kind !== 'rules') throw new Error('ders yok');
  for (const r of nun.rules) {
    for (const o of r.ornekler) {
      const m = ruleSample(o).match(/(?:ن[\u0652\u06E2]?|[\u064B\u064C\u064D]\u06E2?ا?)\s?([\u0621-\u064A])/);
      expect(r.harfler!.replace('ء', 'ءأإا').includes(m?.[1] ?? '?'), `${r.ad}: ${ruleSample(o)}`).toBe(true);
    }
  }
});

test('hece okunuşları', () => {
  const by = (lesson: string, id: string) => {
    const l = LESSONS.find((x) => x.id === lesson);
    return l?.kind === 'cells' ? l.cells.find((c) => c.id === id)?.okunus : undefined;
  };
  expect([by('cezm', 'cezm-be'), by('cezm', 'cezm-sad'), by('cezm', 'cezm-ra')]).toEqual(['eb', 'as', 'er']);
  expect([by('sedde', 'sedde-be'), by('sedde', 'sedde-kaf')]).toEqual(['ebbe', 'akka']);
  expect([by('tenvin', 'tenvin1-be'), by('tenvin', 'tenvin2-sad'), by('med', 'med1-kaf'), by('med', 'med2-be'), by('med', 'med3-be')]).toEqual(['ben', 'sın', 'kâ', 'bî', 'bû']);
});

test('harf sınavı: her soruda dört farklı seçenek ve doğru yanıt var', () => {
  let n = 0;
  const quiz = makeQuiz(10, () => ((n = (n * 9301 + 49297) % 233280), n / 233280));
  expect(new Set(quiz.map((q) => q.answer.id)).size).toBe(10);
  for (const q of quiz) {
    expect(new Set(q.options.map((o) => o.id)).size).toBe(4);
    expect(q.options).toContain(q.answer);
  }
});

test('ayet işareti', () => expect(ayahMark(255)).toBe('۝٢٥٥'));

test('okunuş: bütün ayetler var, metinle güncel, bilinen sureler doğru', () => {
  expect(okunusData).toEqual(metin.sureler.map((s) => s.map(okunus)));
  for (const a of okunusData.flat()) expect(a).toMatch(/^[A-ZÇĞİÖŞÜÂÎÛ][a-zçğıöşüâîû’ -]+$/);
  expect(surahReading(1)).toEqual([
    'Bismillâhi’r-rahmâni’r-rahîm', 'Elhamdü lillâhi rabbi’l-âlemîn', 'Er-rahmâni’r-rahîm', 'Mâliki yevmi’d-dîn', 'İyyâke na’büdü ve iyyâke neste’în', 'İhdine’s-sırâta’l-müstakîm',
    'Sırâta’l-lezîne en’amte aleyhim ğayri’l-mağdûbi aleyhim ve le’d-dâllîn',
  ]);
  expect(surahReading(112)).toEqual(['Kul hüvallâhü ehad', 'Allâhü’s-samed', 'Lem yelid ve lem yûled', 'Ve lem yekün lehû küfüven ehad']);
  expect(surahReading(113)).toEqual(['Kul e’ûzü birabbi’l-felak', 'Min şerri mâ halak', 'Ve min şerri ğâsikın izâ vekab', 'Ve min şerri’n-neffâsâti fi’l-ukad', 'Ve min şerri hâsidin izâ hased']);
  expect(surahReading(108)).toEqual(['İnnâ a’taynâke’l-kevser', 'Fesalli lirabbike ve’nhar', 'İnne şânieke hüve’l-ebter']);
  expect([surahReading(2)[0], surahReading(36)[0], surahReading(68)[0]]).toEqual(['Elif lâm mîm', 'Yâ sîn', 'Nûn ve’l-kalemi ve mâ yesturûn']);
  expect(surahReading(93)[4]).toBe('Ve lesevfe yü’tîke rabbüke feterdâ');
});

test('Tâhâ durakları: her vakte bir durak, ayetler sûrenin içinde', () => {
  expect(TAHA_STOPS.map((s) => s.key)).toEqual(PRAYER_ORDER);
  for (const s of TAHA_STOPS) for (const n of s.ayahs) expect(surahText(TAHA)[n - 1]).toBeTruthy();
  expect(surahReading(TAHA)[13]).toContain('ekımi’s-salâte');
  expect(tahaStop(undefined).key).toBe('yatsi');
});

test('eski ad "NÛR" yeni ada geçer, kullanıcının yazdığı başlık korunur', () => {
  expect([normalizeSettings({ appName: 'NÛR' }).appName, normalizeSettings({}).appName, normalizeSettings({ appName: 'Evim' }).appName]).toEqual(['Taha', 'Taha', 'Evim']);
});
