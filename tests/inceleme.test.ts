// @ts-expect-error node türleri projede yok; test Node'da çalışır
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { isReviewCode, sha256 } from '@/services/inceleme';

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
});
