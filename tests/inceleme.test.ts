// @ts-expect-error node türleri projede yok; test Node'da çalışır
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { LICENSE_HASHES } from '@/data/lisanslar';
import { isLicensed, isReviewCode, licenseOf, sha256 } from '@/services/inceleme';

describe('inceleme kodu', () => {
  it('özet, bilinen SHA-256 ile aynıdır', () => {
    for (let n = 0; n < 200; n++) {
      const t = 'Ab9-'.repeat(50).slice(0, n);
      expect(sha256(t)).toBe(createHash('sha256').update(t).digest('hex'));
    }
  });
  it('yanlış ya da boş kodu kabul etmez', () => {
    expect(isReviewCode('')).toBe(false);
    expect(isReviewCode('TAHA-AAAA-AAAA-AAAA')).toBe(false);
  });
  it('hediye kodları: 20 ayrı özet, yanlış kod açmaz', () => {
    expect(new Set(LICENSE_HASHES).size).toBe(20);
    for (const h of LICENSE_HASHES) expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(licenseOf('')).toBeNull();
    expect(licenseOf('TAHA-AAAA-AAAA-AAAA-AAAA')).toBeNull();
    expect(isLicensed(undefined)).toBe(false);
  });
});
