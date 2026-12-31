import { createHash, randomInt } from 'node:crypto';

const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CODE_LENGTH = 12;

export function normalizeChildCode(code: string): string {
  // D-10: separators are ignored and ambiguous Crockford symbols map consistently.
  return code
    .toUpperCase()
    .replace(/[-\s]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
}

export function displayChildCode(code: string): string {
  const normalized = normalizeChildCode(code);
  return `${normalized.slice(0, 4)}-${normalized.slice(4, 8)}-${normalized.slice(8, 12)}`;
}

export function hashChildCode(code: string): string {
  // FR-C02, BR-05, D-10: only the normalized code's SHA-256 digest is persisted.
  return createHash('sha256').update(normalizeChildCode(code)).digest('hex');
}

export function generateChildCode(): string {
  // D-10: CSPRNG with rejection sampling over the exact Crockford alphabet.
  let code = '';
  while (code.length < CODE_LENGTH) {
    code += CROCKFORD_ALPHABET[randomInt(CROCKFORD_ALPHABET.length)];
  }
  return displayChildCode(code);
}
