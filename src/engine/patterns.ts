/**
 * Backgrounds that can be built behind the portrait.
 * Each one returns a role (0, 1 or 2) for a stud; the theme gives a color to each role.
 */
import { GRID } from './kits.ts';

export interface PatternContext {
  /** Center of the face (or of the picture), in studs. */
  cx: number;
  cy: number;
  /** Half height of the head, in studs. */
  r: number;
  /** Top corner with the most room. */
  freeSide: 'left' | 'right';
}
export type Pattern = (x: number, y: number, c: PatternContext) => 0 | 1 | 2;

const MID = (GRID - 1) / 2;
const mod = (a: number, n: number) => ((a % n) + n) % n;
/** Repeatable noise between 0 and 1. */
export const noise = (x: number, y: number, seed = 0) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

export const rays: Pattern = (x, y, c) => {
  const turn = Math.atan2(y - c.cy, x - c.cx) / (2 * Math.PI);
  return (Math.floor(turn * 28 + 0.5) & 1) as 0 | 1;
};

export const sun: Pattern = (x, y, c) => {
  const d = Math.hypot(x - c.cx, y - c.cy);
  const r = Math.min(21, Math.max(17, c.r * 1.55));
  if (d < r) return 0;
  if (d < r + 2.2) return 2;
  return Math.floor((d - r - 2.2) / 5) % 2 ? 0 : 1;
};

export const checks: Pattern = (x, y) => (((x / 5) | 0) + ((y / 5) | 0)) % 2 ? 1 : 0;

export const dots: Pattern = (x, y) => {
  const near = (cx: number, cy: number) => Math.hypot(mod(x - cx + 5, 10) - 5, mod(y - cy + 5, 10) - 5) < 2.6;
  return near(2, 2) || near(7, 7) ? 1 : 0;
};

const HEART = ['.11.11.', '1111111', '1111111', '.11111.', '..111..', '...1...'];
export const hearts: Pattern = (x, y) => {
  const row = Math.floor((y + 1) / 8);
  const u = mod(x + (row % 2 ? 6 : 1), 10);
  const v = mod(y + 1, 8);
  const on = HEART[v]?.[u] === '1';
  if (!on) return 0;
  return (Math.floor((x + (row % 2 ? 6 : 1)) / 10) + row) % 2 ? 1 : 2;
};

export const waves: Pattern = (x, y) => {
  const crest = y + 1.9 * Math.sin((x / GRID) * Math.PI * 8);
  const band = mod(Math.floor(crest / 3), 4);
  return (band === 0 ? 0 : band === 2 ? 2 : 1) as 0 | 1 | 2;
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const night: Pattern = (x, y, c) => {
  // the crescent goes in the top corner that the head leaves free
  const side = c.freeSide === 'left' ? 1 : -1;
  const mx = side > 0 ? 7.5 : GRID - 8.5;
  if (Math.hypot(x - mx, y - 8) < 5.2 && Math.hypot(x - mx - side * 2.7, y - 6.8) > 4.5) return 2;
  const gx = Math.floor(x / 6);
  const gy = Math.floor(y / 6);
  const sx = gx * 6 + 1 + Math.floor(noise(gx, gy, 3) * 4);
  const sy = gy * 6 + 1 + Math.floor(noise(gx, gy, 9) * 4);
  if (Math.hypot(x - mx, y - 8) > 8 && noise(gx, gy, 5) > 0.3 && x === sx && y === sy) return 2;
  const dither = BAYER[(y % 4) * 4 + (x % 4)] / 16 - 0.47;
  return y / GRID + dither * 0.34 < 0.56 ? 0 : 1;
};

/** Striped beach towel. */
export const fouta: Pattern = (_x, y) => {
  const rows = '0000112000022211';
  return Number(rows[mod(y + 2, rows.length)]) as 0 | 1 | 2;
};

/** Eight-pointed star tiles. */
export const zellige: Pattern = (x, y) => {
  const tx = Math.floor((x + 1) / 11);
  const ty = Math.floor((y + 1) / 11);
  const dx = Math.abs(mod(x + 1, 11) - 5);
  const dy = Math.abs(mod(y + 1, 11) - 5);
  const star = dx + dy <= 5 || Math.max(dx, dy) <= 3;
  if (!star || dx + dy === 2 || (dx + dy < 2 && dx + dy > 0)) return 0;
  return (tx + ty) % 2 ? 1 : 2;
};

/** Stepped diamonds of a Kairouan rug. */
export const margoum: Pattern = (x, y) => {
  const dx = Math.abs(mod(x, 14) - 6.5);
  const dy = Math.abs(mod(y + 3, 14) - 6.5);
  const ring = Math.floor((dx + dy) / 2);
  return (ring % 3) as 0 | 1 | 2;
};

/** Studded door under a horseshoe arch. */
export const medina: Pattern = (x, y) => {
  const dx = Math.abs(x - MID);
  const inArch = (grow: number) => Math.hypot(dx, y - 22) < 20.5 + grow || (y > 34 && dx < 17.5 + grow);
  if (!inArch(0)) return inArch(2.2) ? 2 : 1;
  // nails along the leaves of the door, and the gap between them
  return dx < 1 || (x % 3 === 1 && y % 6 === 3) || (x % 6 === 1 && y % 3 === 0) ? 2 : 0;
};

export const confetti: Pattern = (x, y) => {
  const n = noise(Math.floor(x / 2) + (y % 4 < 2 ? 0 : 0.5), Math.floor(y / 2), 2);
  return (n < 0.34 ? 0 : n < 0.67 ? 1 : 2) as 0 | 1 | 2;
};
