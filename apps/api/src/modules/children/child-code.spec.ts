import { createHash } from 'node:crypto';
import {
  displayChildCode,
  generateChildCode,
  hashChildCode,
  normalizeChildCode,
} from './child-code';

describe('D-10 child codes', () => {
  it('normalizes separators, case and ambiguous characters', () => {
    // D-10: the same human entry must always produce one lookup hash.
    expect(normalizeChildCode('abcd-efgh-iolk')).toBe('ABCDEFGH101K');
    expect(displayChildCode('abcd-efgh-iolk')).toBe('ABCD-EFGH-101K');
  });

  it('hashes only the normalized plaintext code', () => {
    // FR-C02, BR-05: plaintext is never the persistence representation.
    const expected = createHash('sha256').update('0123456789AB').digest('hex');
    expect(hashChildCode('o123-4567-89ab')).toBe(expected);
  });

  it('generates 12 Crockford characters in display format', () => {
    // D-10: generation uses CSPRNG and the 32 accepted symbols.
    const codes = Array.from({ length: 20 }, () => generateChildCode());
    for (const code of codes) {
      expect(code).toMatch(
        /^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{4}-[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{4}-[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{4}$/,
      );
    }
    expect(new Set(codes).size).toBe(codes.length);
  });
});
