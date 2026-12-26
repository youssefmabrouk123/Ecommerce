/**
 * Finds faces and the person in a photo, on the device.
 * Works on plain pixel buffers so it can be tested outside the browser.
 */
import { runModel, type Model } from './nn.ts';

export const FACE_INPUT = 128;
export const PERSON_INPUT = 256;

export interface Face {
  /** Box and eyes, as fractions of the square picture given to `detectFaces`. */
  x: number;
  y: number;
  w: number;
  h: number;
  eyes: { x: number; y: number };
  score: number;
}

/** Anchors of the short-range BlazeFace model: 16×16 cells × 2, then 8×8 cells × 6. */
const ANCHORS: [number, number][] = (() => {
  const list: [number, number][] = [];
  for (const [cells, count] of [[16, 2], [8, 6]]) {
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        for (let k = 0; k < count; k++) list.push([(x + 0.5) / cells, (y + 0.5) / cells]);
      }
    }
  }
  return list;
})();

const overlap = (a: Face, b: Face) => {
  const w = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2);
  const h = Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2);
  if (w <= 0 || h <= 0) return 0;
  return (w * h) / (a.w * a.h + b.w * b.h - w * h);
};

export function keepBest(faces: Face[]): Face[] {
  const kept: Face[] = [];
  for (const face of faces.slice().sort((a, b) => b.score - a.score)) {
    if (kept.every((k) => overlap(k, face) < 0.3)) kept.push(face);
  }
  return kept;
}

/** @param rgba square picture, 128 × 128 */
export async function detectFaces(model: Model, rgba: Uint8ClampedArray, minScore = 0.6): Promise<Face[]> {
  const input = new Float32Array(FACE_INPUT * FACE_INPUT * 3);
  for (let i = 0, o = 0; i < rgba.length; i += 4) {
    input[o++] = rgba[i] / 127.5 - 1;
    input[o++] = rgba[i + 1] / 127.5 - 1;
    input[o++] = rgba[i + 2] / 127.5 - 1;
  }
  const [boxes, scores] = await runModel(model, input);
  const found: Face[] = [];
  ANCHORS.forEach(([ax, ay], i) => {
    const score = 1 / (1 + Math.exp(-scores[i]));
    if (score < minScore) return;
    const at = (k: number) => boxes[i * 16 + k] / FACE_INPUT;
    found.push({
      x: ax + at(0),
      y: ay + at(1),
      w: at(2),
      h: at(3),
      eyes: { x: ax + (at(4) + at(6)) / 2, y: ay + (at(5) + at(7)) / 2 },
      score,
    });
  });
  return keepBest(found);
}

/** @param rgba square picture, 256 × 256. Returns the person mask, same size, 0 to 1. */
export async function findPerson(model: Model, rgba: Uint8ClampedArray): Promise<Float32Array> {
  const input = new Float32Array(PERSON_INPUT * PERSON_INPUT * 3);
  for (let i = 0, o = 0; i < rgba.length; i += 4) {
    input[o++] = rgba[i] / 255;
    input[o++] = rgba[i + 1] / 255;
    input[o++] = rgba[i + 2] / 255;
  }
  const [mask] = await runModel(model, input);
  return mask;
}

export interface Frame {
  /** Top-left corner and side of the square kept, in photo pixels. */
  x: number;
  y: number;
  size: number;
}

/** Best square around the faces; the middle of the photo when there is none. */
export function autoFrame(width: number, height: number, faces: Face[]): Frame {
  const shortest = Math.min(width, height);
  if (!faces.length) {
    return { x: (width - shortest) / 2, y: (height - shortest) * (height > width ? 0.35 : 0.5), size: shortest };
  }
  const biggest = Math.max(...faces.map((f) => f.h));
  const kept = faces.filter((f) => f.h > biggest * 0.45);
  const left = Math.min(...kept.map((f) => f.x - f.w / 2));
  const right = Math.max(...kept.map((f) => f.x + f.w / 2));
  const top = Math.min(...kept.map((f) => f.y - f.h / 2));
  const bottom = Math.max(...kept.map((f) => f.y + f.h / 2));
  const head = biggest;
  // hair above, shoulders below
  const size = Math.min(shortest, Math.max(right - left + head * 1.15, bottom - top + head * 1.3));
  const x = (left + right) / 2 - size / 2;
  const y = (top + bottom) / 2 - size * 0.5 - head * 0.02;
  return {
    x: Math.min(Math.max(0, x), width - size),
    y: Math.min(Math.max(0, y), height - size),
    size,
  };
}
