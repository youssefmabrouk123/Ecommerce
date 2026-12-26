/**
 * Draws the example mosaics shown on the site: one pixel per brick, enlarged by the pages.
 * Run after changing the colors, the themes or the example photos:
 *
 *   node outils/mosaiques.mts
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { GRID, KITS } from '../src/engine/kits.ts';
import { compose, countColors, packGrid, sample, THEMES, type ThemeId } from '../src/engine/mosaic.ts';
import { parseModel } from '../src/engine/nn.ts';
import { rgb } from '../src/engine/render.ts';
import { autoFrame, detectFaces, findPerson } from '../src/engine/vision.ts';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const model = (name: string) => {
  const file = readFileSync(`${root}modeles/${name}.bin`);
  return parseModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
};
const faceModel = model('visage');
const personModel = model('personne');

const pixels = async (image: Buffer, size: number) =>
  new Uint8ClampedArray(await sharp(image).resize(size, size, { fit: 'fill' }).ensureAlpha().raw().toBuffer());

async function read(path: string) {
  const { width, height } = await sharp(path).metadata();
  const side = Math.max(width, height);
  const left = (side - width) >> 1;
  const top = (side - height) >> 1;
  const square = await sharp(path)
    .extend({ left, right: side - width - left, top, bottom: side - height - top, background: '#000' })
    .png()
    .toBuffer();
  const faces = (await detectFaces(faceModel, await pixels(square, 128))).map((f) => ({
    ...f,
    x: f.x * side - left,
    y: f.y * side - top,
    w: f.w * side,
    h: f.h * side,
  }));
  const frame = autoFrame(width, height, faces);
  const crop = await sharp(path)
    .extract({ left: Math.round(frame.x), top: Math.round(frame.y), width: Math.floor(frame.size), height: Math.floor(frame.size) })
    .png()
    .toBuffer();
  return sample(
    await pixels(crop, 400),
    400,
    await findPerson(personModel, await pixels(crop, 256)),
    256,
    faces.map((f) => ({
      x: (f.x - frame.x) / frame.size,
      y: (f.y - frame.y) / frame.size,
      w: f.w / frame.size,
      h: f.h / frame.size,
    })),
  );
}

const ALL = THEMES.map((t) => t.id);
const PICTURES: Record<string, readonly ThemeId[]> = {
  papi: ALL,
  ines: ['margoum', 'fidele'],
  sami: ['medina', 'gravure'],
  couple: ['nuit', 'coeurs'],
  chat: ['zellige', 'fidele'],
};

const grids: Record<string, string> = {};
for (const [name, themes] of Object.entries(PICTURES)) {
  const picture = await read(`${root}images/exemples/${name}.jpg`);
  for (const id of themes) {
    const { grid } = compose(picture, THEMES.find((t) => t.id === id)!);
    if (Math.max(...countColors(grid)) > 700) throw new Error(`${name}-${id} needs too many bricks`);
    grids[`${name}-${id}`] = packGrid(grid);
    for (const kit of KITS) {
      const raw = Buffer.alloc(GRID * GRID * 3);
      grid.forEach((color, i) => raw.set(rgb(kit.colors[color].hex), i * 3));
      mkdirSync(`${root}mosaiques/${kit.id}`, { recursive: true });
      await sharp(raw, { raw: { width: GRID, height: GRID, channels: 3 } })
        .png({ palette: true, colours: 8, effort: 10 })
        .toFile(`${root}mosaiques/${kit.id}/${name}-${id}.png`);
    }
  }
}
// the guided demo on the home page builds a real section of this one
writeFileSync(fileURLToPath(new URL('../src/config/exemple.json', import.meta.url)), JSON.stringify({ grid: grids['papi-rayons'] }) + '\n');
console.log(Object.keys(grids).length * KITS.length, 'mosaics');
