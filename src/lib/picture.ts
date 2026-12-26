import { BRAND } from '@/config/shop';
import { getKit, GRID, type KitId } from '@/engine/kits';
import { drawPixels } from '@/engine/render';

const WIDTH = 2160;
const HEIGHT = 1620;
const STUD = WIDTH / 108;

const image = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

/** The mosaic in its frame on the sunny wall, as a square picture to share. */
export async function wallPicture(grid: ArrayLike<number>, kitId: KitId): Promise<Blob> {
  const kit = getKit(kitId);
  const [light, gloss] = await Promise.all([image('/images/mur-lumiere-2160.webp'), image('/images/mur-reflets-2160.webp')]);
  const pixels = document.createElement('canvas');
  drawPixels(pixels, grid, kit);

  const scene = document.createElement('canvas');
  scene.width = WIDTH;
  scene.height = HEIGHT;
  const c = scene.getContext('2d')!;
  c.fillStyle = kit.colors[3].hex;
  c.fillRect(0, 0, WIDTH, HEIGHT);
  c.imageSmoothingEnabled = false;
  c.drawImage(pixels, 50 * STUD, 15.5 * STUD, GRID * STUD, GRID * STUD);
  c.globalCompositeOperation = 'multiply';
  c.drawImage(light, 0, 0, WIDTH, HEIGHT);
  c.globalCompositeOperation = 'screen';
  c.drawImage(gloss, 0, 0, WIDTH, HEIGHT);

  // square crop around the frame, with the name of the shop under it
  const out = document.createElement('canvas');
  out.width = out.height = 1400;
  const o = out.getContext('2d')!;
  const side = 70 * STUD;
  o.drawImage(scene, 38 * STUD, 6 * STUD, side, side, 0, 0, 1400, 1400);
  o.fillStyle = kit.colors[0].hex;
  o.font = '800 44px Rubik, system-ui, sans-serif';
  o.textAlign = 'right';
  o.fillText(BRAND.name, 1352, 1352);
  return new Promise((resolve, reject) => out.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('empty'))), 'image/jpeg', 0.9));
}
