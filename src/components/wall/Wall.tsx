import type { ReactNode } from 'react';
import s from './Wall.module.css';

/**
 * A framed mosaic on a sunlit wall.
 *
 * The scene is one colorless render: `lumiere` darkens what is under it (shadows
 * of the bricks, the frame and a window grille), `reflets` adds the highlights.
 * Any mosaic and any wall color can therefore be placed underneath, including
 * the visitor's own portrait.
 */
export function Wall({
  children,
  className = '',
  eager = false,
}: {
  /** The mosaic: an <img> or <canvas>, one pixel per brick. */
  children: ReactNode;
  className?: string;
  eager?: boolean;
}) {
  const loading = eager ? 'eager' : 'lazy';
  return (
    <div className={`${s.stage} ${className}`}>
      <div className={s.art}>{children}</div>
      {/* eslint-disable @next/next/no-img-element -- already sized and compressed */}
      <img
        className={s.light}
        src="/images/mur-lumiere-1080.webp"
        srcSet="/images/mur-lumiere-1080.webp 1080w, /images/mur-lumiere-2160.webp 2160w"
        sizes="(max-width: 760px) 190vw, 1300px"
        width={1080}
        height={810}
        alt=""
        loading={loading}
        fetchPriority={eager ? 'high' : 'auto'}
      />
      <img
        className={s.gloss}
        src="/images/mur-reflets-1080.webp"
        srcSet="/images/mur-reflets-1080.webp 1080w, /images/mur-reflets-2160.webp 2160w"
        sizes="(max-width: 760px) 190vw, 1300px"
        width={1080}
        height={810}
        alt=""
        loading={loading}
      />
    </div>
  );
}

/** Where the mosaic sits in the render, as fractions of its width and height. */
export const ART = { left: 50 / 108, top: 15.5 / 81, width: 50 / 108, height: 50 / 81 };
