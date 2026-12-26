import { describe, expect, it } from 'vitest';
import example from '@/config/exemple.json';
import { builtEdges, colorSteps, rowSteps, runs, sectionCells, sectionName, sectionOrigin, SECTIONS, SECTION_STUDS } from '@/engine/guide';
import { GRID, SECTION, STUDS } from '@/engine/kits';
import { unpackGrid } from '@/engine/mosaic';

const text = typeof example === 'string' ? example : (Object.values(example).find((v) => typeof v === 'string' && v.length === STUDS) as string);
const grid = unpackGrid(text)!;
const sections = Array.from({ length: SECTIONS }, (_, i) => i);

describe('the building guide', () => {
  it('names sections from A1 to E5, letters to the right', () => {
    expect(sectionName(0)).toBe('A1');
    expect(sectionName(4)).toBe('E1');
    expect(sectionName(5)).toBe('A2');
    expect(sectionName(SECTIONS - 1)).toBe('E5');
    expect(sectionOrigin(6)).toEqual({ column: 11, row: 11 });
  });

  it('rebuilds the whole picture when every step is followed', () => {
    for (const mode of [colorSteps, rowSteps]) {
      const built = new Uint8Array(STUDS).fill(255);
      for (const section of sections) {
        const { column, row } = sectionOrigin(section);
        const cells = sectionCells(grid, section);
        for (const step of mode(cells)) {
          for (const stud of step.studs) {
            const at = (row - 1 + Math.floor(stud / SECTION)) * GRID + column - 1 + (stud % SECTION);
            expect(built[at]).toBe(255); // no brick is asked twice
            built[at] = step.color ?? cells[stud];
          }
        }
      }
      expect(built).toEqual(grid);
    }
  });

  it('never asks for zero bricks', () => {
    for (const section of sections) {
      for (const step of colorSteps(sectionCells(grid, section))) expect(step.studs.length).toBeGreaterThan(0);
    }
  });

  it('counts each row in runs of the same color', () => {
    const cells = sectionCells(grid, 12);
    for (let row = 0; row < SECTION; row++) {
      const read = runs(cells, row).flatMap(([color, count]) => new Array<number>(count).fill(color));
      expect(read).toEqual(cells.slice(row * SECTION, (row + 1) * SECTION));
    }
  });

  it('shows the edges of the neighbours already built, and only those', () => {
    expect(builtEdges(grid, 0, sections)).toEqual({
      right: sectionCells(grid, 1).filter((_, i) => i % SECTION === 0),
      bottom: sectionCells(grid, 5).slice(0, SECTION),
    });
    // E1 and A2 follow each other but don't touch
    expect(builtEdges(grid, 5, [4])).toEqual({});
    const middle = builtEdges(grid, 12, [7, 11]);
    expect(Object.keys(middle).sort()).toEqual(['left', 'top']);
    expect(middle.top).toEqual(sectionCells(grid, 7).slice(SECTION_STUDS - SECTION));
  });
});
