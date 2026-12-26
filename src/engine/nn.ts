/**
 * Tiny neural-network runner for the two small models in /public/modeles.
 *
 * It lets the browser find faces and separate the person from the background
 * without sending the photo anywhere and without a multi-megabyte runtime.
 * Tensors are stored height × width × channels.
 */

type Shape = number[];
interface Node {
  op: string;
  in: number[];
  out: number;
  shape: Shape;
  stride?: number;
  same?: boolean;
  size?: [number, number];
  align?: boolean;
  half?: boolean;
}
interface Header {
  input: { id: number; shape: Shape };
  outputs: number[];
  weights: Record<string, { shape: Shape; at: number; size: number }>;
  ops: Node[];
}
interface Tensor {
  shape: Shape;
  data: Float32Array;
}

export interface Model {
  header: Header;
  weights: Map<number, Tensor>;
}

function halfToFloat(source: Uint16Array): Float32Array {
  const out = new Float32Array(source.length);
  for (let i = 0; i < source.length; i++) {
    const h = source[i];
    const sign = h & 0x8000 ? -1 : 1;
    const exponent = (h >> 10) & 0x1f;
    const fraction = h & 0x3ff;
    out[i] =
      exponent === 0
        ? sign * fraction * 2 ** -24
        : exponent === 31
          ? sign * Infinity
          : sign * (1 + fraction / 1024) * 2 ** (exponent - 15);
  }
  return out;
}

export function parseModel(buffer: ArrayBuffer): Model {
  const length = new DataView(buffer).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length))) as Header;
  const all = halfToFloat(new Uint16Array(buffer, 4 + length));
  const weights = new Map<number, Tensor>();
  for (const [id, w] of Object.entries(header.weights)) {
    weights.set(Number(id), { shape: w.shape, data: all.subarray(w.at, w.at + w.size) });
  }
  return { header, weights };
}

const outSize = (size: number, kernel: number, stride: number, same: boolean) =>
  same ? Math.ceil(size / stride) : Math.ceil((size - kernel + 1) / stride);
const padBefore = (size: number, kernel: number, stride: number, same: boolean) =>
  same ? Math.max(0, (Math.ceil(size / stride) - 1) * stride + kernel - size) >> 1 : 0;

function conv(x: Tensor, w: Tensor, b: Tensor, node: Node): Tensor {
  const [, H, W, C] = x.shape;
  const [K, kh, kw] = w.shape;
  const s = node.stride!;
  const same = node.same!;
  const oh = outSize(H, kh, s, same);
  const ow = outSize(W, kw, s, same);
  const pt = padBefore(H, kh, s, same);
  const pl = padBefore(W, kw, s, same);
  const out = new Float32Array(oh * ow * K);
  const X = x.data;
  const F = w.data;
  const B = b.data;
  let o = 0;
  if (kh === 1 && kw === 1) {
    for (let y = 0; y < oh; y++) {
      for (let xx = 0; xx < ow; xx++) {
        const base = (y * s * W + xx * s) * C;
        for (let k = 0, f = 0; k < K; k++) {
          let sum = B[k];
          let c = 0;
          for (; c + 3 < C; c += 4, f += 4) {
            sum += X[base + c] * F[f] + X[base + c + 1] * F[f + 1] + X[base + c + 2] * F[f + 2] + X[base + c + 3] * F[f + 3];
          }
          for (; c < C; c++, f++) sum += X[base + c] * F[f];
          out[o++] = sum;
        }
      }
    }
  } else {
    for (let y = 0; y < oh; y++) {
      for (let xx = 0; xx < ow; xx++) {
        for (let k = 0; k < K; k++) {
          let sum = B[k];
          for (let i = 0; i < kh; i++) {
            const yy = y * s - pt + i;
            if (yy < 0 || yy >= H) continue;
            for (let j = 0; j < kw; j++) {
              const xj = xx * s - pl + j;
              if (xj < 0 || xj >= W) continue;
              const a = (yy * W + xj) * C;
              const f = ((k * kh + i) * kw + j) * C;
              for (let c = 0; c < C; c++) sum += X[a + c] * F[f + c];
            }
          }
          out[o++] = sum;
        }
      }
    }
  }
  return { shape: [1, oh, ow, K], data: out };
}

function depthwise(x: Tensor, w: Tensor, b: Tensor, node: Node): Tensor {
  const [, H, W, C] = x.shape;
  const [, kh, kw] = w.shape;
  const s = node.stride!;
  const same = node.same!;
  const oh = outSize(H, kh, s, same);
  const ow = outSize(W, kw, s, same);
  const pt = padBefore(H, kh, s, same);
  const pl = padBefore(W, kw, s, same);
  const out = new Float32Array(oh * ow * C);
  for (let y = 0; y < oh; y++) {
    for (let xx = 0; xx < ow; xx++) {
      const o = (y * ow + xx) * C;
      for (let c = 0; c < C; c++) out[o + c] = b.data[c];
      for (let i = 0; i < kh; i++) {
        const yy = y * s - pt + i;
        if (yy < 0 || yy >= H) continue;
        for (let j = 0; j < kw; j++) {
          const xj = xx * s - pl + j;
          if (xj < 0 || xj >= W) continue;
          const a = (yy * W + xj) * C;
          const f = (i * kw + j) * C;
          for (let c = 0; c < C; c++) out[o + c] += x.data[a + c] * w.data[f + c];
        }
      }
    }
  }
  return { shape: [1, oh, ow, C], data: out };
}

function pool(x: Tensor, node: Node, max: boolean): Tensor {
  const [, H, W, C] = x.shape;
  const [kh, kw] = node.size!;
  const s = node.stride!;
  const oh = outSize(H, kh, s, node.same!);
  const ow = outSize(W, kw, s, node.same!);
  const pt = padBefore(H, kh, s, node.same!);
  const pl = padBefore(W, kw, s, node.same!);
  const out = new Float32Array(oh * ow * C);
  for (let y = 0; y < oh; y++) {
    for (let xx = 0; xx < ow; xx++) {
      for (let c = 0; c < C; c++) {
        let v = max ? -Infinity : 0;
        let n = 0;
        for (let i = 0; i < kh; i++) {
          const yy = y * s - pt + i;
          if (yy < 0 || yy >= H) continue;
          for (let j = 0; j < kw; j++) {
            const xj = xx * s - pl + j;
            if (xj < 0 || xj >= W) continue;
            const a = x.data[(yy * W + xj) * C + c];
            if (max) v = a > v ? a : v;
            else v += a;
            n++;
          }
        }
        out[(y * ow + xx) * C + c] = max ? v : v / n;
      }
    }
  }
  return { shape: [1, oh, ow, C], data: out };
}

function resize(x: Tensor, node: Node): Tensor {
  const [, H, W, C] = x.shape;
  const [, oh, ow] = node.shape;
  const out = new Float32Array(oh * ow * C);
  const scale = (size: number, target: number) => (node.align && target > 1 ? (size - 1) / (target - 1) : size / target);
  const sy = scale(H, oh);
  const sx = scale(W, ow);
  const at = (i: number, k: number) => (node.half ? Math.max(0, (i + 0.5) * k - 0.5) : i * k);
  for (let y = 0; y < oh; y++) {
    const fy = at(y, sy);
    const y0 = Math.min(H - 1, Math.floor(fy));
    const y1 = Math.min(H - 1, y0 + 1);
    const ty = fy - y0;
    for (let xx = 0; xx < ow; xx++) {
      const fx = at(xx, sx);
      const x0 = Math.min(W - 1, Math.floor(fx));
      const x1 = Math.min(W - 1, x0 + 1);
      const tx = fx - x0;
      for (let c = 0; c < C; c++) {
        const a = x.data[(y0 * W + x0) * C + c];
        const b = x.data[(y0 * W + x1) * C + c];
        const d = x.data[(y1 * W + x0) * C + c];
        const e = x.data[(y1 * W + x1) * C + c];
        out[(y * ow + xx) * C + c] = (a + (b - a) * tx) * (1 - ty) + (d + (e - d) * tx) * ty;
      }
    }
  }
  return { shape: node.shape, data: out };
}

function upconv(x: Tensor, w: Tensor, b: Tensor): Tensor {
  const [, H, W, C] = x.shape;
  const out = new Float32Array(H * 2 * W * 2);
  for (let y = 0; y < H; y++) {
    for (let xx = 0; xx < W; xx++) {
      const a = (y * W + xx) * C;
      for (let i = 0; i < 4; i++) {
        let sum = b.data[0];
        for (let c = 0; c < C; c++) sum += x.data[a + c] * w.data[i * C + c];
        out[(y * 2 + (i >> 1)) * W * 2 + xx * 2 + (i & 1)] = sum;
      }
    }
  }
  return { shape: [1, H * 2, W * 2, 1], data: out };
}

const map = (x: Tensor, f: (v: number) => number): Tensor => ({ shape: x.shape, data: x.data.map(f) });

function broadcast(x: Tensor, y: Tensor, f: (a: number, b: number) => number): Tensor {
  if (x.data.length < y.data.length) return broadcast(y, x, (a, b) => f(b, a));
  const n = y.data.length;
  const out = new Float32Array(x.data.length);
  for (let i = 0; i < out.length; i++) out[i] = f(x.data[i], y.data[i % n]);
  return { shape: x.shape, data: out };
}

function step(node: Node, args: Tensor[]): Tensor {
  const [x, y, z] = args;
  switch (node.op) {
    case 'CONV_2D':
      return conv(x, y, z, node);
    case 'DEPTHWISE_CONV_2D':
      return depthwise(x, y, z, node);
    case 'UPCONV_2X2':
      return upconv(x, y, z);
    case 'MAX_POOL_2D':
      return pool(x, node, true);
    case 'AVERAGE_POOL_2D':
      return pool(x, node, false);
    case 'RESIZE_BILINEAR':
      return resize(x, node);
    case 'RELU':
      return map(x, (v) => (v > 0 ? v : 0));
    case 'HARD_SWISH':
      return map(x, (v) => (v * Math.min(6, Math.max(0, v + 3))) / 6);
    case 'LOGISTIC':
      return map(x, (v) => 1 / (1 + Math.exp(-v)));
    case 'ADD':
      return broadcast(x, y, (a, b) => a + b);
    case 'MUL':
      return broadcast(x, y, (a, b) => a * b);
    case 'RESHAPE':
      return { shape: node.shape, data: x.data };
    case 'PAD': {
      const from = x.shape[3];
      const to = node.shape[3];
      const out = new Float32Array(node.shape[1] * node.shape[2] * to);
      for (let i = 0, a = 0; a < x.data.length; i += to, a += from) out.set(x.data.subarray(a, a + from), i);
      return { shape: node.shape, data: out };
    }
    case 'CONCATENATION': {
      const out = new Float32Array(x.data.length + y.data.length);
      out.set(x.data);
      out.set(y.data, x.data.length);
      return { shape: node.shape, data: out };
    }
    default:
      throw new Error(`Unknown operator ${node.op}`);
  }
}

const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Runs the model. Gives the page a chance to redraw between layers. */
export async function runModel(model: Model, input: Float32Array): Promise<Float32Array[]> {
  const { header, weights } = model;
  const live = new Map<number, Tensor>([[header.input.id, { shape: header.input.shape, data: input }]]);
  const lastUse = new Map<number, number>();
  header.ops.forEach((node, i) => node.in.forEach((id) => lastUse.set(id, i)));
  let since = performance.now();
  for (let i = 0; i < header.ops.length; i++) {
    const node = header.ops[i];
    live.set(node.out, step(node, node.in.map((id) => live.get(id) ?? weights.get(id)!)));
    for (const id of node.in) if (lastUse.get(id) === i && !header.outputs.includes(id)) live.delete(id);
    if (performance.now() - since > 14) {
      await breathe();
      since = performance.now();
    }
  }
  return header.outputs.map((id) => live.get(id)!.data);
}
