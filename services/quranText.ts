const strip = (s: string) =>
  s
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\uFEFF]/g, '')
    .replace(/[\u0671\u0622\u0623\u0625]/g, '\u0627');

const BASMALA = 'بسم الله الرحمن الرحيم';

/**
 * Kur'an API'si besmeleyi Fâtiha ve Tevbe dışındaki surelerin ilk ayetine ekli verir. Besmele o surelerde ayet
 * numarası taşımadığı için ayrılır ve surenin başında ayrıca gösterilir. Metnin harfleri değiştirilmez.
 */
export function splitBasmala(surah: number, ayah: number, text: string): { basmala: string | null; text: string } {
  const clean = text.replace(/\uFEFF/g, '').trim();
  if (ayah !== 1 || surah === 1 || surah === 9) return { basmala: null, text: clean };
  const words = clean.split(/\s+/);
  if (words.length <= 4 || strip(words.slice(0, 4).join(' ')) !== BASMALA) return { basmala: null, text: clean };
  return { basmala: words.slice(0, 4).join(' '), text: words.slice(4).join(' ') };
}
