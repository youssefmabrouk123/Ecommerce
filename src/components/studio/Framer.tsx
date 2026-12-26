'use client';

import { useEffect, useRef, type PointerEvent } from 'react';
import type { Photo } from '@/engine/photo';
import type { Frame } from '@/engine/vision';
import s from './Tools.module.css';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Moves and zooms the square kept from the photo: drag, pinch, wheel, slider or arrow keys. */
export function Framer({
  photo,
  frame,
  onChange,
  onRecenter,
}: {
  photo: Photo;
  frame: Frame;
  onChange: (frame: Frame) => void;
  onRecenter: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const largest = Math.min(photo.width, photo.height);
  const smallest = Math.max(60, largest / 7);

  useEffect(() => {
    const c = canvas.current?.getContext('2d');
    if (!c) return;
    c.imageSmoothingQuality = 'high';
    c.drawImage(photo.canvas, frame.x, frame.y, frame.size, frame.size, 0, 0, c.canvas.width, c.canvas.height);
  }, [photo, frame]);

  /** Keeps the square inside the photo. `u, v` is the point that stays in place while zooming. */
  const place = (x: number, y: number, size: number) => {
    const next = clamp(size, smallest, largest);
    onChange({ x: clamp(x, 0, photo.width - next), y: clamp(y, 0, photo.height - next), size: next });
  };
  const zoom = (size: number, u = 0.5, v = 0.5) => {
    const next = clamp(size, smallest, largest);
    place(frame.x + (frame.size - next) * u, frame.y + (frame.size - next) * v, next);
  };

  const down = (event: PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  };
  const move = (event: PointerEvent<HTMLCanvasElement>) => {
    const map = pointers.current;
    const before = map.get(event.pointerId);
    if (!before) return;
    const box = event.currentTarget.getBoundingClientRect();
    const now = { x: event.clientX, y: event.clientY };
    const other = [...map.entries()].find(([id]) => id !== event.pointerId)?.[1];
    if (other) {
      const ratio = Math.hypot(before.x - other.x, before.y - other.y) / Math.max(1, Math.hypot(now.x - other.x, now.y - other.y));
      zoom(frame.size * ratio, ((now.x + other.x) / 2 - box.left) / box.width, ((now.y + other.y) / 2 - box.top) / box.height);
    } else {
      const k = frame.size / box.width;
      place(frame.x - (now.x - before.x) * k, frame.y - (now.y - before.y) * k, frame.size);
    }
    map.set(event.pointerId, now);
  };
  const up = (event: PointerEvent) => pointers.current.delete(event.pointerId);

  return (
    <div className={s.framer}>
      <canvas
        ref={canvas}
        width={560}
        height={560}
        tabIndex={0}
        role="application"
        aria-label="Cadrage de la photo. Flèches pour déplacer, plus et moins pour zoomer."
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onWheel={(e) => zoom(frame.size * (e.deltaY > 0 ? 1.06 : 0.94))}
        onKeyDown={(e) => {
          const by = frame.size * 0.04;
          const arrows: Record<string, [number, number]> = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] };
          const step = arrows[e.key];
          if (step) place(frame.x + step[0], frame.y + step[1], frame.size);
          else if (e.key === '+' || e.key === '=') zoom(frame.size * 0.93);
          else if (e.key === '-') zoom(frame.size * 1.07);
          else return;
          e.preventDefault();
        }}
      />
      <div className={s.side}>
        <p>Glissez la photo pour la déplacer.</p>
        <label className={s.slider}>
          <span>Zoom</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round((100 * Math.log(largest / frame.size)) / Math.log(largest / smallest))}
            onChange={(e) => zoom(largest * (smallest / largest) ** (Number(e.target.value) / 100))}
          />
        </label>
        <button type="button" className="btn line tight" onClick={onRecenter}>
          {photo.faces.length > 1 ? 'Recentrer sur les visages' : photo.faces.length ? 'Recentrer sur le visage' : 'Recentrer'}
        </button>
      </div>
    </div>
  );
}
