import { LICENSE_HASHES } from '@/data/lisanslar';

/**
 * İnceleme kodu: Google Play inceleme ekibi, satın alma yapmadan Premium ekranlarını açabilsin diye.
 * Kodun kendisi depoda DURMAZ, yalnızca özeti (SHA-256) durur; kod Play Console > Uygulama içeriği > Oturum açma bilgileri'ndedir.
 * Kodu değiştirmek için: printf %s 'YENİ-KOD' | sha256sum
 */
const REVIEW_HASH = '37bb6ecd97962ddb96e8a29f8efad567d33c2cb3e096d01df89ffd65b27270de';

/** Büyük/küçük harf ve boşluk fark etmez. */
export const isReviewCode = (code: string): boolean => sha256(code.replace(/\s/g, '').toUpperCase()) === REVIEW_HASH;

/** Hediye Premium kodu geçerliyse özetini, değilse null döndürür. Tire, boşluk ve büyük/küçük harf fark etmez. */
export function licenseOf(code: string): string | null {
  const hash = sha256(code.toUpperCase().replace(/[^A-Z0-9]/g, ''));
  return isLicensed(hash) ? hash : null;
}
export const isLicensed = (hash?: string): boolean => hash !== undefined && LICENSE_HASHES.includes(hash);

const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

/** Kısa metinlerin SHA-256 özeti (yalnızca ASCII); bunun için yerel modül eklemeye değmez. */
export function sha256(text: string): string {
  const k: number[] = [];
  const h: number[] = [];
  const frac = (x: number) => ((x - Math.floor(x)) * 4294967296) | 0;
  for (let n = 2; k.length < 64; n++) {
    let prime = true;
    for (let i = 2; i * i <= n; i++) if (n % i === 0) prime = false;
    if (!prime) continue;
    if (h.length < 8) h.push(frac(Math.sqrt(n)));
    k.push(frac(Math.cbrt(n)));
  }
  const bytes = [...text].map((c) => c.charCodeAt(0) & 255);
  const bits = bytes.length * 8;
  bytes.push(128);
  while (bytes.length % 64 !== 56) bytes.push(0);
  bytes.push(0, 0, 0, 0, (bits >>> 24) & 255, (bits >>> 16) & 255, (bits >>> 8) & 255, bits & 255);
  for (let o = 0; o < bytes.length; o += 64) {
    const w: number[] = [];
    for (let i = 0; i < 64; i++) {
      if (i < 16) {
        const p = o + i * 4;
        w.push((bytes[p] << 24) | (bytes[p + 1] << 16) | (bytes[p + 2] << 8) | bytes[p + 3]);
      } else {
        const a = w[i - 15];
        const b = w[i - 2];
        w.push((w[i - 16] + (rotr(a, 7) ^ rotr(a, 18) ^ (a >>> 3)) + w[i - 7] + (rotr(b, 17) ^ rotr(b, 19) ^ (b >>> 10))) | 0);
      }
    }
    const s = [...h];
    for (let i = 0; i < 64; i++) {
      const t1 = (s[7] + (rotr(s[4], 6) ^ rotr(s[4], 11) ^ rotr(s[4], 25)) + ((s[4] & s[5]) ^ (~s[4] & s[6])) + k[i] + w[i]) | 0;
      const t2 = ((rotr(s[0], 2) ^ rotr(s[0], 13) ^ rotr(s[0], 22)) + ((s[0] & s[1]) ^ (s[0] & s[2]) ^ (s[1] & s[2]))) | 0;
      s.unshift((t1 + t2) | 0);
      s[4] = (s[4] + t1) | 0;
      s.pop();
    }
    for (let i = 0; i < 8; i++) h[i] = (h[i] + s[i]) | 0;
  }
  return h.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
