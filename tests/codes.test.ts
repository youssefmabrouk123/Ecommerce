import { describe, expect, it } from 'vitest';
import { createBatch, listBatches, listCodes, newCode, openWorkshop, resumeWorkshop, saveProject, setBlocked } from '@/server/codes';
import { ALPHABET, CODE_LENGTH, cleanCode, isWellFormed, showCode } from '@/shared/code';
import { NEW_PROGRESS } from '@/shared/types';
import { freshShop } from './base';

freshShop();
const GRID = '01234'.repeat(500);
const OTHER = '43210'.repeat(500);

describe('kit codes', () => {
  it('spots any wrong or swapped character before asking the server', () => {
    for (let round = 0; round < 40; round++) {
      const code = newCode();
      expect(isWellFormed(code)).toBe(true);
      for (let i = 0; i < CODE_LENGTH; i++) {
        for (const c of ALPHABET) {
          if (c !== code[i]) expect(isWellFormed(code.slice(0, i) + c + code.slice(i + 1))).toBe(false);
        }
        // the check character itself closes the sum: only the body is protected against swaps
        if (i < CODE_LENGTH - 2 && code[i] !== code[i + 1]) {
          expect(isWellFormed(code.slice(0, i) + code[i + 1] + code[i] + code.slice(i + 2))).toBe(false);
        }
      }
    }
  });

  it('accepts what people really type', () => {
    const code = newCode();
    for (const typed of [showCode(code), ` ${code.toLowerCase()} `, showCode(code).replace('-', ' '), code.split('').join(' ')]) {
      expect(cleanCode(typed)).toBe(code);
    }
  });

  it('are all different, and tied to the colors of their box', () => {
    const { id, codes } = createBatch('sidi-bou', 1000, 'Arrivage de mars');
    expect(new Set(codes).size).toBe(1000);
    expect(openWorkshop(codes[0]).kit).toBe('sidi-bou');
    expect(listBatches()).toMatchObject([{ id, kit: 'sidi-bou', total: 1000, used: 1 }]);
    expect(listCodes({ search: codes[0] })).toMatchObject([{ status: 'active', opens: 1 }]);
  });

  it('that were never printed, or were blocked, open nothing', () => {
    expect(() => openWorkshop(newCode())).toThrow('n’existe pas');
    expect(() => openWorkshop('')).toThrow('n’existe pas');
    const [code] = createBatch('pop', 1, '').codes;
    openWorkshop(code);
    setBlocked(code, true);
    expect(() => openWorkshop(code)).toThrow('bloqué');
    expect(resumeWorkshop(code)).toBeNull();
    setBlocked(code, false);
    expect(resumeWorkshop(code)?.code).toBe(code);
  });
});

describe('progress', () => {
  const save = (code: string, done: number[], extra: object = {}, grid = GRID) =>
    saveProject(code, { theme: 'rayons', grid, progress: { ...NEW_PROGRESS, done, ...extra }, undone: [] });

  it('comes back on another device', () => {
    const [code] = createBatch('pop', 1, '').codes;
    openWorkshop(code);
    save(code, [0, 1], { section: 2, step: 3, seconds: 600 });
    expect(openWorkshop(code).project).toMatchObject({ grid: GRID, theme: 'rayons', progress: { done: [0, 1], section: 2, step: 3, seconds: 600 } });
  });

  it('adds up when several people build with the same code', () => {
    const [code] = createBatch('pop', 1, '').codes;
    openWorkshop(code);
    save(code, [0, 1]);
    expect(save(code, [5, 6]).progress.done).toEqual([0, 1, 5, 6]);
  });

  it('lets a section be reopened', () => {
    const [code] = createBatch('pop', 1, '').codes;
    openWorkshop(code);
    save(code, [0, 1, 2]);
    const reopened = saveProject(code, { theme: 'rayons', grid: GRID, progress: { ...NEW_PROGRESS, done: [0, 2] }, undone: [1] });
    expect(reopened.progress.done).toEqual([0, 2]);
  });

  it('starts over with a new picture', () => {
    const [code] = createBatch('pop', 1, '').codes;
    openWorkshop(code);
    save(code, [0, 1, 2], { seconds: 900 });
    expect(save(code, [], {}, OTHER).progress).toMatchObject({ done: [], seconds: 0 });
  });
});
