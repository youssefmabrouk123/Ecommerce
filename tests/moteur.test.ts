import { describe, expect, it } from 'vitest';
import { COLORS, GRID, PER_COLOR, STUDS } from '@/engine/kits';
import {
  assign,
  compose,
  countColors,
  getTheme,
  packGrid,
  sample,
  THEMES,
  unpackGrid,
  type FaceBox,
  type Sample,
} from '@/engine/mosaic';

/** Repeatable random numbers, so a failure can be replayed. */
function random(seed: number) {
  return () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
}

const SIZE = 200;
function photo(tone: (x: number, y: number) => number, mask?: (x: number, y: number) => number, faces: FaceBox[] = []): Sample {
  const rgba = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) rgba.fill(tone(x / SIZE, y / SIZE) * 255, (y * SIZE + x) * 4, (y * SIZE + x) * 4 + 4);
  }
  const subject = mask ? Float32Array.from({ length: GRID * GRID }, (_, i) => mask((i % GRID) / GRID, Math.floor(i / GRID) / GRID)) : null;
  return sample(rgba, SIZE, subject, GRID, faces);
}
const face: FaceBox = { x: 0.5, y: 0.4, w: 0.36, h: 0.44 };
const person = (x: number, y: number) => (Math.hypot((x - 0.5) / 0.24, (y - 0.4) / 0.32) < 1 || (y > 0.7 && Math.abs(x - 0.5) < 0.4) ? 1 : 0);
const noise = random(11);

const PHOTOS: [string, Sample][] = [
  ['a portrait', photo((x, y) => (person(x, y) ? 0.35 + 0.5 * x : 0.9 - 0.3 * y), person, [face])],
  ['a black picture', photo(() => 0)],
  ['a white picture', photo(() => 1)],
  ['a flat grey picture', photo(() => 0.5)],
  ['pure noise', photo(() => noise(), () => (noise() > 0.5 ? 1 : 0), [face])],
  ['a photo without anyone', photo((x) => x)],
  ['a person filling the frame', photo((_, y) => y, () => 1, [face])],
  ['a cut-out full of holes', photo((x) => x, (x, y) => (Math.round(x * GRID) + Math.round(y * GRID)) % 2, [face])],
];

describe('a mosaic can always be built with one box', () => {
  for (const [name, picture] of PHOTOS) {
    it(name, () => {
      for (const theme of THEMES) {
        for (const light of [-1, 0, 1]) {
          const { grid } = compose(picture, theme, { settings: { light, contrast: light, detail: -light } });
          expect(grid).toHaveLength(STUDS);
          const counts = countColors(grid);
          expect(counts).toHaveLength(COLORS);
          expect(Math.max(...counts), `${theme.id}, light ${light}`).toBeLessThanOrEqual(PER_COLOR);
        }
      }
    });
  }

  it('hand-made changes are kept and count in the box', () => {
    const [, picture] = PHOTOS[0];
    const painted = Object.fromEntries(Array.from({ length: PER_COLOR }, (_, i) => [i, 4]));
    for (const theme of THEMES) {
      const { grid } = compose(picture, theme, { painted });
      for (let i = 0; i < PER_COLOR; i++) expect(grid[i]).toBe(4);
      expect(Math.max(...countColors(grid))).toBeLessThanOrEqual(PER_COLOR);
    }
  });

  it('a cut-out redrawn stud by stud never blocks the page', () => {
    const [, picture] = PHOTOS[0];
    const subjectEdits = Object.fromEntries(Array.from({ length: STUDS }, (_, i) => [i, ((i + Math.floor(i / GRID)) % 2) as 0 | 1]));
    for (const theme of THEMES) {
      expect(Math.max(...countColors(compose(picture, theme, { subjectEdits }).grid))).toBeLessThanOrEqual(PER_COLOR);
    }
  });
});

describe('assign', () => {
  /** Tries every split of the sorted tones. */
  const bestByHand = (tones: number[], stock: number[]) => {
    let best = Infinity;
    const walk = (i: number, left: number[], error: number) => {
      if (error >= best) return;
      if (i === tones.length) {
        best = error;
        return;
      }
      for (let k = 0; k < COLORS; k++) {
        if (!left[k]) continue;
        const next = left.slice();
        next[k]--;
        walk(i + 1, next, error + (tones[i] - k / 4) ** 2);
      }
    };
    walk(0, stock, 0);
    return best;
  };

  it('finds the closest possible picture for the bricks available', () => {
    const next = random(5);
    for (let round = 0; round < 60; round++) {
      const tones = Array.from({ length: 8 }, next);
      const stock = Array.from({ length: COLORS }, () => Math.floor(next() * 4));
      const out = new Uint8Array(8);
      const error = assign(Float32Array.from(tones), tones.map((_, i) => i), stock, out);
      const enough = stock.reduce((a, b) => a + b) >= 8;
      if (!enough) {
        expect(error).toBe(Infinity);
        continue;
      }
      expect(error).toBeCloseTo(bestByHand(tones, stock), 5);
      countColors(out).forEach((n, k) => expect(n).toBeLessThanOrEqual(stock[k]));
    }
  });
});

describe('storage', () => {
  it('reads back what it wrote', () => {
    const { grid } = compose(PHOTOS[0][1], getTheme('zellige'));
    expect(unpackGrid(packGrid(grid))).toEqual(grid);
  });
  it('refuses anything else', () => {
    expect(unpackGrid('')).toBeNull();
    expect(unpackGrid('5'.repeat(STUDS))).toBeNull();
    expect(unpackGrid('0'.repeat(STUDS - 1))).toBeNull();
  });
});
