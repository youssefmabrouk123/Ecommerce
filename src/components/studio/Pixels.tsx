'use client';

import { useEffect, useRef } from 'react';
import type { Kit } from '@/engine/kits';
import { drawPixels } from '@/engine/render';

/** A mosaic drawn at one pixel per brick. The parent enlarges it. */
export function Pixels({ grid, kit, label }: { grid: ArrayLike<number>; kit: Kit; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawPixels(ref.current, grid, kit);
  }, [grid, kit]);
  return <canvas ref={ref} width={50} height={50} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}
