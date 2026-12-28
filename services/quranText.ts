const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\uFEFF]/g;

/**
 * Arama için yalın yazı: harekeler ve işaretler atılır, hemzeli elifler tek elif olur. Yalnızca karşılaştırmada
 * kullanılır; ekranda gösterilen metin hiçbir zaman değiştirilmez.
 * uzatma: küçük elifi (ٰ) tam elif sayar — klavyede "العالمين" yazan da "ٱلْعَـٰلَمِينَ"i bulur.
 */
export function bare(text: string, uzatma = false): string {
  return (uzatma ? text.replace(/\u0670/g, '\u0627') : text)
    .replace(MARKS, '')
    .replace(/[\u0671\u0622\u0623\u0625]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\s+/g, ' ')
    .trim();
}

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
/** Ayet sonu işareti: ۝ içinde ayet numarası */
export const ayahMark = (n: number) => `\u06DD${[...String(n)].map((d) => ARABIC_DIGITS[Number(d)]).join('')}`;

/** Türkçe arama: büyük-küçük, şapka ve kesme işareti farkı gözetilmez. */
export const foldTr = (s: string) =>
  s
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f’'\-]/g, '')
    .replace(/ı/g, 'i');
