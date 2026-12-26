/**
 * Browser side of the engine: loads a photo, frames it and reads its tones.
 * The photo never leaves the device.
 */
import { parseModel, type Model } from './nn.ts';
import { sample, type FaceBox, type Sample } from './mosaic.ts';
import { autoFrame, detectFaces, FACE_INPUT, findPerson, keepBest, PERSON_INPUT, type Face, type Frame } from './vision.ts';

const MAX_SIDE = 1400;
const SAMPLE_SIZE = 400;

export interface Photo {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Faces in photo pixels. */
  faces: Face[];
  frame: Frame;
}

let models: Promise<{ face: Model; person: Model } | null> | null = null;

/** Loads both models once. Resolves to null if they can't be reached: framing is then manual. */
function loadModels(base = '/modeles/') {
  models ??= Promise.all(
    ['visage.bin', 'personne.bin'].map(async (name) => {
      const response = await fetch(base + name);
      if (!response.ok) throw new Error(`${name}: ${response.status}`);
      return parseModel(await response.arrayBuffer());
    }),
  ).then(
    ([face, person]) => ({ face, person }),
    () => {
      models = null;
      return null;
    },
  );
  return models;
}
export const warmUp = () => void loadModels();

function newCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.imageSmoothingQuality = 'high';
  return { canvas, context };
}

/** Pixels of a square of the photo, `size` wide. Parts outside the photo are black. */
function readSquare(source: HTMLCanvasElement, frame: Frame, size: number): Uint8ClampedArray {
  // two passes keep fine details when the photo is much larger than the result
  const middle = frame.size > size * 3 ? size * 2 : size;
  const first = newCanvas(middle, middle);
  first.context.drawImage(source, frame.x, frame.y, frame.size, frame.size, 0, 0, middle, middle);
  if (middle === size) return first.context.getImageData(0, 0, size, size).data;
  const second = newCanvas(size, size);
  second.context.drawImage(first.canvas, 0, 0, size, size);
  return second.context.getImageData(0, 0, size, size).data;
}

async function facesIn(model: Model, canvas: HTMLCanvasElement, area: Frame): Promise<Face[]> {
  const found = await detectFaces(model, readSquare(canvas, area, FACE_INPUT));
  return found.map((f) => ({
    ...f,
    x: area.x + f.x * area.size,
    y: area.y + f.y * area.size,
    w: f.w * area.size,
    h: f.h * area.size,
    eyes: { x: area.x + f.eyes.x * area.size, y: area.y + f.eyes.y * area.size },
  }));
}

/** Faces in the whole photo, then in closer views when they are small. */
async function findFaces(model: Model, canvas: HTMLCanvasElement): Promise<Face[]> {
  const { width, height } = canvas;
  const longest = Math.max(width, height);
  const whole = await facesIn(model, canvas, { x: (width - longest) / 2, y: (height - longest) / 2, size: longest });
  if (whole.length) return whole;
  const size = Math.min(width, height) * 0.62;
  const close: Face[] = [];
  for (const u of [0, 0.5, 1]) {
    for (const v of [0, 0.4]) {
      close.push(...(await facesIn(model, canvas, { x: (width - size) * u, y: (height - size) * v, size })));
    }
  }
  return keepBest(close);
}

export class PhotoError extends Error {}

export async function openPhoto(source: Blob | string): Promise<Photo> {
  const url = typeof source === 'string' ? source : URL.createObjectURL(source);
  try {
    const image = new Image();
    image.decoding = 'async';
    image.src = url;
    await image.decode().catch(() => {
      throw new PhotoError('unreadable');
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    if (Math.min(width, height) < 80) throw new PhotoError('small');
    const { canvas, context } = newCanvas(width, height);
    context.fillStyle = '#fff';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    const loaded = await loadModels();
    const faces = loaded ? await findFaces(loaded.face, canvas) : [];
    return { canvas, width, height, faces, frame: autoFrame(width, height, faces) };
  } finally {
    if (typeof source !== 'string') URL.revokeObjectURL(url);
  }
}

/** Reads the framed part of the photo: tones, subject and faces, one value per stud. */
export async function readFrame(photo: Photo, frame: Frame): Promise<Sample> {
  const loaded = await loadModels();
  const mask = loaded ? await findPerson(loaded.person, readSquare(photo.canvas, frame, PERSON_INPUT)) : null;
  const faces: FaceBox[] = photo.faces
    .map((f) => ({
      x: (f.x - frame.x) / frame.size,
      y: (f.y - frame.y) / frame.size,
      w: f.w / frame.size,
      h: f.h / frame.size,
    }))
    .filter((f) => f.x > 0.02 && f.x < 0.98 && f.y > 0.02 && f.y < 0.98);
  return sample(readSquare(photo.canvas, frame, SAMPLE_SIZE), SAMPLE_SIZE, mask, PERSON_INPUT, faces);
}
