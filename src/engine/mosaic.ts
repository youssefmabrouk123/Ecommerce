/**
 * Turns a photo into a brick mosaic that can really be built with one kit.
 *
 * 1. `sample` reduces the framed photo to one tone per stud.
 * 2. `compose` applies a theme and gives each stud one of the five colors,
 *    never using more bricks of a color than the box contains.
 */
import { COLORS, GRID, PER_COLOR, STUDS } from './kits.ts';
import type { Pattern, PatternContext } from './patterns.ts';
import * as P from './patterns.ts';

const N = GRID;
const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);

/* ------------------------------------------------------------------ input */

export interface FaceBox {
  /** Center and size, as fractions of the framed square. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Sample {
  /** Average tone of each stud, 0 black to 1 white. */
  tone: Float32Array;
  /** Tone of the darkest part of each stud: keeps eyes, brows and lips. */
  dark: Float32Array;
  /** Share of each stud covered by the subject, 0 to 1. */
  subject: Float32Array;
  hasSubject: boolean;
  faces: FaceBox[];
}

/**
 * @param rgba   square image, `size` pixels per side, `size` a multiple of 50
 * @param mask   optional subject mask, `maskSize` pixels per side, 0 to 1
 */
export function sample(
  rgba: Uint8ClampedArray,
  size: number,
  mask: Float32Array | null,
  maskSize: number,
  faces: FaceBox[],
): Sample {
  const m = size / N;
  const tone = new Float32Array(STUDS);
  const dark = new Float32Array(STUDS);
  const subject = new Float32Array(STUDS);
  const cell = new Float32Array(m * m);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let sum = 0;
      for (let j = 0, k = 0; j < m; j++) {
        for (let i = 0; i < m; i++, k++) {
          const p = ((y * m + j) * size + x * m + i) * 4;
          cell[k] = (0.36 * rgba[p] + 0.54 * rgba[p + 1] + 0.1 * rgba[p + 2]) / 255;
          sum += cell[k];
        }
      }
      const i = y * N + x;
      tone[i] = sum / cell.length;
      cell.sort();
      let low = 0;
      const quarter = Math.max(1, cell.length >> 2);
      for (let k = 0; k < quarter; k++) low += cell[k];
      dark[i] = low / quarter;
    }
  }
  let covered = 0;
  if (mask) {
    const s = maskSize / N;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        let sum = 0;
        let count = 0;
        for (let yy = Math.floor(y * s); yy < Math.ceil((y + 1) * s); yy++) {
          for (let xx = Math.floor(x * s); xx < Math.ceil((x + 1) * s); xx++) {
            sum += mask[yy * maskSize + xx];
            count++;
          }
        }
        covered += subject[y * N + x] = sum / count;
      }
    }
  }
  const hesitant = mask ? mask.reduce((n, v) => n + (v > 0.15 && v < 0.85 ? 1 : 0), 0) / mask.length : 1;
  const hasSubject = covered > STUDS * 0.08 && covered < STUDS * 0.97 && (faces.length > 0 || hesitant < 0.06);
  if (!hasSubject) fillEllipse(subject);
  return { tone, dark, subject, hasSubject, faces };
}

/** Used when no person is found (a pet, an object): keeps the middle of the picture. */
function fillEllipse(subject: Float32Array) {
  for (let i = 0; i < STUDS; i++) {
    const dx = ((i % N) - 24.5) / 20.5;
    const dy = (Math.floor(i / N) - 24.5) / 22.5;
    subject[i] = dx * dx + dy * dy < 1 ? 1 : 0;
  }
}

/* ----------------------------------------------------------------- themes */

export type ThemeId =
  | 'fidele' | 'affiche' | 'grain' | 'gravure'
  | 'soleil' | 'rayons' | 'coeurs' | 'damier' | 'pois' | 'confettis' | 'nuit'
  | 'medina' | 'zellige' | 'margoum' | 'fouta' | 'mer';

export interface Theme {
  id: ThemeId;
  name: string;
  blurb: string;
  family: 'photo' | 'graphique' | 'tunisie';
  contrast?: number;
  detail?: number;
  smooth?: boolean;
  texture?: 'grain' | 'lines';
  background?: {
    pattern: Pattern;
    /** Color ranks for roles 0, 1, 2, from the best-looking choice to the fallback. */
    roles: readonly (readonly [number, number, number])[];
    outline: 'light' | 'dark' | 'none';
  };
}

export const THEMES: readonly Theme[] = [
  { id: 'fidele', name: 'Fidèle', blurb: 'La photo entière, avec son décor', family: 'photo' },
  { id: 'affiche', name: 'Affiche', blurb: 'De grands aplats, très contrastés', family: 'photo', contrast: 1.4, detail: 0.85, smooth: true },
  { id: 'grain', name: 'Grain', blurb: 'Des dégradés fins, brique par brique', family: 'photo', texture: 'grain' },
  { id: 'gravure', name: 'Gravure', blurb: 'Des lignes, comme sur un billet', family: 'photo', contrast: 1.1, texture: 'lines' },
  {
    id: 'soleil', name: 'Soleil', blurb: 'Un grand disque et ses anneaux', family: 'graphique',
    background: { pattern: P.sun, roles: [[3, 2, 4], [2, 1, 4], [4, 3, 1], [1, 2, 4]], outline: 'light' },
  },
  {
    id: 'rayons', name: 'Rayons', blurb: 'Des rayons qui partent du visage', family: 'graphique',
    background: { pattern: P.rays, roles: [[3, 2, 4], [2, 1, 4], [4, 3, 0]], outline: 'light' },
  },
  {
    id: 'coeurs', name: 'Cœurs', blurb: 'Pour un mariage ou une fête', family: 'graphique',
    background: { pattern: P.hearts, roles: [[3, 2, 2], [4, 2, 3], [2, 1, 1], [1, 2, 3]], outline: 'light' },
  },
  {
    id: 'damier', name: 'Damier', blurb: 'Un damier net et graphique', family: 'graphique',
    background: { pattern: P.checks, roles: [[3, 2, 4], [2, 1, 4], [4, 3, 0]], outline: 'light' },
  },
  {
    id: 'pois', name: 'Pois', blurb: 'De gros pois façon bande dessinée', family: 'graphique',
    background: { pattern: P.dots, roles: [[3, 2, 4], [2, 1, 4], [1, 2, 4]], outline: 'light' },
  },
  {
    id: 'confettis', name: 'Confettis', blurb: 'Une fête, avec toutes les couleurs', family: 'graphique',
    background: { pattern: P.confetti, roles: [[3, 2, 1], [4, 3, 2], [2, 1, 0]], outline: 'light' },
  },
  {
    id: 'nuit', name: 'Nuit', blurb: 'Un ciel étoilé et son croissant', family: 'graphique',
    background: { pattern: P.night, roles: [[0, 1, 4], [1, 2, 4]], outline: 'light' },
  },
  {
    id: 'medina', name: 'Médina', blurb: 'Une porte cloutée sous son arc', family: 'tunisie',
    background: { pattern: P.medina, roles: [[2, 3, 0], [1, 3, 4], [1, 2, 4], [3, 4, 1]], outline: 'light' },
  },
  {
    id: 'zellige', name: 'Zellige', blurb: 'Des étoiles à huit branches', family: 'tunisie',
    background: { pattern: P.zellige, roles: [[4, 2, 3], [4, 1, 2], [1, 2, 3], [0, 1, 2]], outline: 'light' },
  },
  {
    id: 'margoum', name: 'Margoum', blurb: 'Les losanges des tapis de Kairouan', family: 'tunisie',
    background: { pattern: P.margoum, roles: [[2, 3, 1], [3, 2, 4], [1, 2, 0]], outline: 'light' },
  },
  {
    id: 'fouta', name: 'Fouta', blurb: 'Les rayures de la fouta', family: 'tunisie',
    background: { pattern: P.fouta, roles: [[4, 2, 3], [3, 1, 2], [2, 1, 4]], outline: 'light' },
  },
  {
    id: 'mer', name: 'Mer', blurb: 'Des vagues, de Bizerte à Djerba', family: 'tunisie',
    background: { pattern: P.waves, roles: [[4, 2, 3], [3, 1, 2], [2, 0, 1]], outline: 'light' },
  },
];

export const getTheme = (id: ThemeId): Theme => THEMES.find((t) => t.id === id)!;
export const isThemeId = (value: unknown): value is ThemeId => THEMES.some((t) => t.id === value);

/* --------------------------------------------------------------- settings */

export interface Settings {
  /** All from -1 to 1, 0 being the automatic setting. */
  light: number;
  contrast: number;
  detail: number;
}
export const NEUTRAL: Settings = { light: 0, contrast: 0, detail: 0 };

/* ------------------------------------------------------------------ tones */

function blur(v: Float32Array, radius: number): Float32Array {
  const pass = (source: Float32Array, dx: number, dy: number) => {
    const out = new Float32Array(STUDS);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) {
          sum += source[clamp(y + k * dy, 0, N - 1) * N + clamp(x + k * dx, 0, N - 1)];
        }
        out[y * N + x] = sum / (2 * radius + 1);
      }
    }
    return out;
  };
  return pass(pass(v, 1, 0), 0, 1);
}

function median3(v: Float32Array): Float32Array {
  const out = new Float32Array(STUDS);
  const box = new Float32Array(9);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let k = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) box[k++] = v[clamp(y + dy, 0, N - 1) * N + clamp(x + dx, 0, N - 1)];
      }
      box.sort();
      out[y * N + x] = box[4];
    }
  }
  return out;
}

function percentile(values: number[], p: number): number {
  const sorted = Float32Array.from(values).sort();
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
}

/** Weight of the face areas for each stud: 1 inside, fading out. */
function faceWeights(faces: FaceBox[]): { all: Float32Array; eyes: Float32Array } {
  const all = new Float32Array(STUDS);
  const eyes = new Float32Array(STUDS);
  for (let i = 0; i < STUDS; i++) {
    for (const face of faces) {
      const dx = ((i % N) + 0.5) / N - face.x;
      const dy = (Math.floor(i / N) + 0.5) / N - face.y;
      const w = clamp((1.25 - Math.hypot(dx / (face.w * 0.62), dy / (face.h * 0.72))) / 0.35);
      all[i] = Math.max(all[i], w);
      // less around the mouth: lips must not turn into a black line
      eyes[i] = Math.max(eyes[i], dy / face.h < 0.08 ? w : w * 0.35);
    }
  }
  return { all, eyes };
}

export function toneMap(s: Sample, theme: Theme, settings: Settings): Float32Array {
  const detail = clamp((theme.detail ?? 1) + settings.detail, 0, 2);
  const face = faceWeights(s.faces);
  // thin dark features would vanish in an average: pull those studs towards their dark part
  let v = s.tone.map((t, i) => {
    return t - (t - s.dark[i]) * (0.2 + 0.6 * face.eyes[i]) * Math.min(1, detail);
  });
  if (theme.smooth) {
    // large flat areas everywhere except on the face, which keeps its features
    const flat = s.faces.length ? median3(median3(v)) : median3(v);
    v = v.map((t, i) => flat[i] + (t - flat[i]) * face.all[i] * 0.85);
  }

  // stretch on the subject only, so a bright window or a dark wall doesn't steal the range
  const inside: number[] = [];
  const skin: number[] = [];
  for (let i = 0; i < STUDS; i++) {
    if (s.subject[i] > 0.5) inside.push(v[i]);
    if (face.all[i] > 0.9) skin.push(v[i]);
  }
  const lo = percentile(inside, 0.03);
  const hi = Math.max(percentile(inside, 0.975), lo + 0.12);
  v = v.map((t) => clamp((t - lo) / (hi - lo), -0.2, 1.2));

  // local contrast
  const soft = blur(v, 4);
  v = v.map((t, i) => t + (t - soft[i]) * 0.75 * detail * (0.6 + 0.6 * face.all[i]));

  // bring the face near the lighter colors when the photo is under- or over-exposed
  if (skin.length > 20) {
    const middle = clamp((percentile(skin, 0.55) - lo) / (hi - lo), 0.05, 0.95);
    const target = middle + clamp(0.7 - middle, -0.12, 0.22);
    const gamma = Math.log(target) / Math.log(middle);
    v = v.map((t) => (t <= 0 ? t : t ** gamma));
  }

  const gamma = 2 ** (-settings.light * 0.9);
  const contrast = (theme.contrast ?? 1.08) * 2 ** (settings.contrast * 0.8);
  return v.map((t, i) => {
    let x = clamp(t, 0.0001, 1.3) ** gamma;
    x = (x - 0.5) * contrast + 0.5;
    if (theme.texture === 'grain') x += (BAYER[(Math.floor(i / N) % 4) * 4 + (i % N) % 4] / 16 - 0.47) * 0.24;
    if (theme.texture === 'lines') x += Math.floor(i / N) % 2 ? 0.1 : -0.1;
    return clamp(x);
  });
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/* ------------------------------------------------------------- assignment */

/**
 * Gives each of `cells` the color rank closest to its tone, within `stock`.
 *
 * With one tone axis the best solution always cuts the sorted tones into
 * consecutive runs, one per color, so an exact optimum is found by dynamic
 * programming with a sliding-window minimum.
 *
 * Returns the squared error, or Infinity when there aren't enough bricks.
 */
export function assign(tones: Float32Array, cells: number[], stock: number[], out: Uint8Array): number {
  const n = cells.length;
  const level = (k: number) => k / (COLORS - 1);
  if (stock.reduce((a, b) => a + Math.max(0, b), 0) < n) return Infinity;
  const order = cells.slice().sort((a, b) => tones[a] - tones[b]);

  const nearest = new Array<number>(COLORS).fill(0);
  let error = 0;
  for (const i of order) {
    const k = Math.round(clamp(tones[i]) * (COLORS - 1));
    nearest[k]++;
    out[i] = k;
    error += (tones[i] - level(k)) ** 2;
  }
  if (nearest.every((c, k) => c <= stock[k])) return error;

  let best = new Float64Array(n + 1).fill(Infinity);
  best[0] = 0;
  const from: Int32Array[] = [];
  const cost = new Float64Array(n + 1);
  for (let k = 0; k < COLORS; k++) {
    for (let j = 0; j < n; j++) cost[j + 1] = cost[j] + (tones[order[j]] - level(k)) ** 2;
    const next = new Float64Array(n + 1);
    const cut = new Int32Array(n + 1);
    const window = new Int32Array(n + 1);
    let head = 0;
    let tail = 0;
    const cap = Math.max(0, stock[k]);
    for (let j = 0; j <= n; j++) {
      const value = best[j] - cost[j];
      while (tail > head && best[window[tail - 1]] - cost[window[tail - 1]] >= value) tail--;
      window[tail++] = j;
      while (window[head] < j - cap) head++;
      cut[j] = window[head];
      next[j] = best[cut[j]] - cost[cut[j]] + cost[j];
    }
    best = next;
    from.push(cut);
  }
  for (let k = COLORS - 1, j = n; k >= 0; k--) {
    const a = from[k][j];
    for (let i = a; i < j; i++) out[order[i]] = k;
    j = a;
  }
  return best[n];
}

export function countColors(cells: ArrayLike<number>): number[] {
  const counts = new Array<number>(COLORS).fill(0);
  for (let i = 0; i < cells.length; i++) counts[cells[i]]++;
  return counts;
}

/* ---------------------------------------------------------------- compose */

export interface ComposeOptions {
  settings?: Settings;
  stock?: number[];
  /** Studs forced in (1) or out (0) of the subject by the user. */
  subjectEdits?: Record<number, 0 | 1>;
  /** Bricks painted by the user, as color ranks. They count in the stock. */
  painted?: Record<number, number>;
}

export interface Mosaic {
  /** Color rank of each stud, row by row, 0 (darkest) to 4 (lightest). */
  grid: Uint8Array;
  /** How the background was drawn, to extend it past the plate. */
  backdrop: { colors: readonly [number, number, number]; context: PatternContext } | null;
}

/** Which studs belong to the subject, cleaned of holes and crumbs. */
export function subjectStuds(s: Sample, edits: Record<number, 0 | 1> = {}): Uint8Array {
  let on: Uint8Array = Uint8Array.from(s.subject, (v) => (v > 0.45 ? 1 : 0));
  for (let pass = 0; pass < 2; pass++) {
    const next = Uint8Array.from(on);
    for (let i = 0; i < STUDS; i++) {
      const x = i % N;
      const y = (i / N) | 0;
      let same = 0;
      let total = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (x + dx < 0 || x + dx >= N || y + dy < 0 || y + dy >= N) continue;
        total++;
        same += on[(y + dy) * N + x + dx];
      }
      if (on[i] && same <= 1) next[i] = 0;
      if (!on[i] && same >= Math.min(3, total)) next[i] = 1;
    }
    on = next;
  }
  for (const [i, value] of Object.entries(edits)) on[Number(i)] = value;
  return on;
}

export function compose(s: Sample, theme: Theme, options: ComposeOptions = {}): Mosaic {
  const settings = options.settings ?? NEUTRAL;
  const painted = Object.entries(options.painted ?? {}).map(([i, color]) => [Number(i), color] as const);
  const stock = (options.stock ?? new Array<number>(COLORS).fill(PER_COLOR)).slice();
  const free = new Uint8Array(STUDS).fill(1);
  for (const [i, color] of painted) {
    stock[color]--;
    free[i] = 0;
  }
  const tones = toneMap(s, theme, settings);
  const everything = Array.from({ length: STUDS }, (_, i) => i).filter((i) => free[i]);
  const finish = (mosaic: Mosaic): Mosaic => {
    for (const [i, color] of painted) mosaic.grid[i] = color;
    return mosaic;
  };

  if (!theme.background) {
    const out = new Uint8Array(STUDS);
    assign(tones, everything, stock, out);
    if (!theme.texture) tidy(out, everything, stock);
    return finish({ grid: out, backdrop: null });
  }

  const on = subjectStuds(s, options.subjectEdits);
  const { pattern: draw, roles, outline } = theme.background;
  const context = framing(s, on);
  const subject = everything.filter((i) => on[i]);
  const edge = outline === 'none' ? [] : everything.filter((i) => !on[i] && touches(on, i));
  const isEdge = new Uint8Array(STUDS);
  for (const i of edge) isEdge[i] = 1;

  let best: (Mosaic & { error: number }) | null = null;
  for (const [choice, colors] of roles.entries()) {
    const grid = new Uint8Array(STUDS);
    const left = stock.slice();
    const rim = outline === 'dark' || colors[0] === 4 ? 0 : 4;
    for (const i of everything) {
      if (on[i]) continue;
      grid[i] = isEdge[i] ? rim : colors[draw(i % N, (i / N) | 0, context)];
      left[grid[i]]--;
    }
    // too much of one color: hand the extra studs, taken evenly, to the least used color
    for (let k = 0; k < COLORS; k++) {
      while (left[k] < 0) {
        const spare = left.indexOf(Math.max(...left));
        const outside = everything.filter((i) => !on[i] && grid[i] === k);
        const pattern = outside.filter((i) => !isEdge[i]);
        const pool = pattern.length ? pattern : outside;
        const every = Math.max(1, Math.floor(pool.length / -left[k]));
        for (let p = 0; p < pool.length && left[k] < 0; p += every) {
          grid[pool[p]] = spare;
          left[k]++;
          left[spare]--;
        }
      }
    }
    const error = assign(tones, subject, left, grid) * (1 + choice * 0.12);
    if (!best || error < best.error) {
      tidy(grid, subject, left);
      best = { grid, error, backdrop: { colors, context } };
    }
  }
  return finish({ grid: best!.grid, backdrop: best!.backdrop });
}

/* ---------------------------------------------------------------- storage */

export const packGrid = (grid: Uint8Array): string => Array.from(grid).join('');
export function unpackGrid(text: string): Uint8Array | null {
  if (text.length !== STUDS || /[^0-4]/.test(text)) return null;
  return Uint8Array.from(text, Number);
}

function touches(on: Uint8Array, i: number): boolean {
  const x = i % N;
  const y = (i / N) | 0;
  return (
    (x > 0 && on[i - 1] === 1) || (x < N - 1 && on[i + 1] === 1) || (y > 0 && on[i - N] === 1) || (y < N - 1 && on[i + N] === 1)
  );
}

function framing(s: Sample, on: Uint8Array): PatternContext {
  let left = 0;
  let right = 0;
  for (let y = 0; y < 15; y++) {
    for (let x = 0; x < 15; x++) {
      left += on[y * N + x];
      right += on[y * N + N - 1 - x];
    }
  }
  const freeSide = left <= right ? 'left' : 'right';
  if (s.faces.length) {
    const left = Math.min(...s.faces.map((f) => f.x - f.w / 2));
    const right = Math.max(...s.faces.map((f) => f.x + f.w / 2));
    const top = Math.min(...s.faces.map((f) => f.y - f.h / 2));
    const bottom = Math.max(...s.faces.map((f) => f.y + f.h / 2));
    return { cx: ((left + right) / 2) * N, cy: ((top + bottom) / 2) * N, r: ((bottom - top) * N) / 2 + 4, freeSide };
  }
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (let i = 0; i < STUDS; i++) {
    if (!on[i]) continue;
    sx += i % N;
    sy += (i / N) | 0;
    n++;
  }
  return n ? { cx: sx / n, cy: sy / n - 3, r: 12, freeSide } : { cx: 24.5, cy: 22, r: 12, freeSide };
}

/** Removes single bricks lost in another color, when the stock allows it. */
function tidy(grid: Uint8Array, cells: number[], stock: number[]) {
  const used = countColors(cells.map((i) => grid[i]));
  const inside = new Uint8Array(STUDS);
  for (const i of cells) inside[i] = 1;
  for (const i of cells) {
    const x = i % N;
    const y = (i / N) | 0;
    const near = new Array<number>(COLORS).fill(0);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || x + dx < 0 || x + dx >= N || y + dy < 0 || y + dy >= N) continue;
        const j = (y + dy) * N + x + dx;
        if (inside[j]) near[grid[j]]++;
      }
    }
    if (near[grid[i]] > 0) continue;
    const k = near.indexOf(Math.max(...near));
    if (near[k] < 5 || used[k] >= stock[k]) continue;
    used[grid[i]]--;
    used[k]++;
    grid[i] = k;
  }
}
