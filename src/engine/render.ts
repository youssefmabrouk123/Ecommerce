/** Draws bricks on a canvas, seen from above and lit from the top left. */
import { GRID, SECTION, type Kit } from './kits.ts';

/**
 * Light and shadow of one brick, in a 20 × 20 box, drawn over its flat color.
 * The same shapes are used by the `.bricks` class in globals.css.
 */
export const SHADING: readonly { d: string; fill: string }[] = [
  { d: 'M0 0H20L19 1H1V19L0 20Z', fill: 'rgba(255,255,255,.2)' },
  { d: 'M20 20H0L1 19H19V1L20 0Z', fill: 'rgba(0,0,0,.24)' },
  { d: 'M10.9 4.9A6.2 6.2 0 1 1 5 10.9A5.8 5.8 0 1 0 10.9 4.9Z', fill: 'rgba(0,0,0,.24)' },
  { d: 'M4.2 10A5.8 5.8 0 1 1 15.8 10A5.8 5.8 0 1 1 4.2 10Z', fill: 'rgba(255,255,255,.08)' },
  { d: 'M5.9 14.1A5.8 5.8 0 0 1 14.1 5.9L13.5 6.5A4.95 4.95 0 0 0 6.5 13.5Z', fill: 'rgba(255,255,255,.42)' },
];

let shapes: { path: Path2D; fill: string }[] | null = null;

export function brickSprites(colors: readonly string[], unit: number): HTMLCanvasElement[] {
  shapes ??= SHADING.map(({ d, fill }) => ({ path: new Path2D(d), fill }));
  return colors.map((color) => {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = unit;
    const c = sprite.getContext('2d')!;
    c.fillStyle = color;
    c.fillRect(0, 0, unit, unit);
    if (unit >= 5) {
      c.scale(unit / 20, unit / 20);
      for (const shape of shapes!) {
        c.fillStyle = shape.fill;
        c.fill(shape.path);
      }
    }
    return sprite;
  });
}

export const hexes = (kit: Kit) => kit.colors.map((c) => c.hex);

/** Fills the canvas with the mosaic. `width` is in device pixels, rounded down to whole bricks. */
export function drawMosaic(canvas: HTMLCanvasElement, grid: ArrayLike<number>, kit: Kit, width: number) {
  const unit = Math.max(1, Math.floor(width / GRID));
  if (canvas.width !== unit * GRID) canvas.width = canvas.height = unit * GRID;
  const context = canvas.getContext('2d')!;
  const sprites = brickSprites(hexes(kit), unit);
  for (let i = 0; i < grid.length; i++) context.drawImage(sprites[grid[i]], (i % GRID) * unit, Math.floor(i / GRID) * unit);
}

/** One pixel per brick, to be enlarged with `image-rendering: pixelated`. */
export function drawPixels(canvas: HTMLCanvasElement, grid: ArrayLike<number>, kit: Kit) {
  canvas.width = canvas.height = GRID;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(GRID, GRID);
  const colors = kit.colors.map((c) => rgb(c.hex));
  for (let i = 0; i < grid.length; i++) image.data.set([...colors[grid[i]], 255], i * 4);
  context.putImageData(image, 0, 0);
}

export function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

/** Relative luminance, 0 to 1. */
export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Darkest or lightest color of the kit, whichever reads best on `hex`. */
export function inkOn(hex: string, kit: Kit): string {
  const l = luminance(hex);
  const [dark, light] = [kit.colors[0].hex, kit.colors[4].hex];
  const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  return ratio(l, luminance(dark)) >= ratio(l, luminance(light)) ? dark : light;
}

/** Lines between building sections. */
export function drawSections(canvas: HTMLCanvasElement, color: string) {
  const context = canvas.getContext('2d')!;
  const step = (canvas.width / GRID) * SECTION;
  context.strokeStyle = color;
  context.lineWidth = Math.max(1, canvas.width / 400);
  for (let p = step; p < canvas.width - 1; p += step) {
    context.beginPath();
    context.moveTo(p, 0);
    context.lineTo(p, canvas.width);
    context.moveTo(0, p);
    context.lineTo(canvas.width, p);
    context.stroke();
  }
}
