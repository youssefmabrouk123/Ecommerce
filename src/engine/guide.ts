/** Splits a mosaic into building sections and steps. */
import { COLORS, GRID, SECTION, type Kit } from './kits.ts';

export const SECTIONS_PER_SIDE = GRID / SECTION;
export const SECTIONS = SECTIONS_PER_SIDE ** 2;
export const SECTION_STUDS = SECTION ** 2;

/** A1 is the top-left corner: letters go right, numbers go down. */
export const sectionName = (s: number) =>
  String.fromCharCode(65 + (s % SECTIONS_PER_SIDE)) + (Math.floor(s / SECTIONS_PER_SIDE) + 1);

/** First column and row of a section, counted from 1. */
export const sectionOrigin = (s: number) => ({
  column: (s % SECTIONS_PER_SIDE) * SECTION + 1,
  row: Math.floor(s / SECTIONS_PER_SIDE) * SECTION + 1,
});

export function sectionCells(grid: Uint8Array, s: number): number[] {
  const { column, row } = sectionOrigin(s);
  const cells: number[] = [];
  for (let y = 0; y < SECTION; y++) {
    for (let x = 0; x < SECTION; x++) cells.push(grid[(row - 1 + y) * GRID + column - 1 + x]);
  }
  return cells;
}

/** Colors along each side of a section, taken from the neighbours already built. */
export type Edges = Partial<Record<'top' | 'right' | 'bottom' | 'left', number[]>>;
export function builtEdges(grid: Uint8Array, s: number, done: number[]): Edges {
  const edges: Edges = {};
  const column = s % SECTIONS_PER_SIDE;
  const along = (section: number, pick: (i: number) => number) => {
    const cells = sectionCells(grid, section);
    return Array.from({ length: SECTION }, (_, i) => cells[pick(i)]);
  };
  const last = SECTION - 1;
  if (done.includes(s - SECTIONS_PER_SIDE)) edges.top = along(s - SECTIONS_PER_SIDE, (i) => last * SECTION + i);
  if (done.includes(s + SECTIONS_PER_SIDE)) edges.bottom = along(s + SECTIONS_PER_SIDE, (i) => i);
  if (column > 0 && done.includes(s - 1)) edges.left = along(s - 1, (i) => i * SECTION + last);
  if (column < SECTIONS_PER_SIDE - 1 && done.includes(s + 1)) edges.right = along(s + 1, (i) => i * SECTION);
  return edges;
}

export interface Step {
  /** Studs of the section to fill, 0 to 99. */
  studs: number[];
  /** Color rank for a color step, null when the step is a row. */
  color: number | null;
  row: number | null;
}

/** One step per color, in the order of the bags. */
export function colorSteps(cells: number[]): Step[] {
  return Array.from({ length: COLORS }, (_, color) => ({
    color,
    row: null,
    studs: cells.flatMap((c, i) => (c === color ? [i] : [])),
  })).filter((step) => step.studs.length > 0);
}

/** One step per row, from top to bottom. */
export function rowSteps(): Step[] {
  return Array.from({ length: SECTION }, (_, row) => ({
    color: null,
    row,
    studs: Array.from({ length: SECTION }, (__, x) => row * SECTION + x),
  }));
}

/** "3 noir, 2 corail…" for one row, as [color, count] pairs. */
export function runs(cells: number[], row: number): [number, number][] {
  const list: [number, number][] = [];
  for (const color of cells.slice(row * SECTION, (row + 1) * SECTION)) {
    const last = list[list.length - 1];
    if (last && last[0] === color) last[1]++;
    else list.push([color, 1]);
  }
  return list;
}

export const spoken = (cells: number[], row: number, kit: Kit): string =>
  runs(cells, row)
    .map(([color, count]) => `${count} ${kit.colors[color].name}`)
    .join(', ');
