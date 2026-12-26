/**
 * Kit codes: eight characters, shown as "K7QF-9M2X".
 * No 0/O, 1/I/L, which people misread on a printed card. The last character is
 * a check digit: a typing mistake is spotted before asking the server.
 */
export const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const CODE_LENGTH = 8;

const BASE = ALPHABET.length; // 31, a prime: catches any wrong or swapped character

export function checkCharacter(body: string): string {
  let sum = 0;
  for (let i = 0; i < body.length; i++) sum += (i + 1) * ALPHABET.indexOf(body[i]);
  return ALPHABET[sum % BASE];
}

/** Upper case, without spaces or dashes. */
export const cleanCode = (input: string) => input.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, CODE_LENGTH);

export function isWellFormed(code: string): boolean {
  return (
    code.length === CODE_LENGTH &&
    [...code].every((c) => ALPHABET.includes(c)) &&
    checkCharacter(code.slice(0, -1)) === code[CODE_LENGTH - 1]
  );
}

export const showCode = (code: string) => (code.length > 4 ? `${code.slice(0, 4)}-${code.slice(4)}` : code);
