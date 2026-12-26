const LETTERS: Record<string, string[]> = {
  F: ['###', '#..', '##.', '#..', '#..'],
  S: ['###', '#..', '###', '..#', '###'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  A: ['###', '#.#', '###', '#.#', '#.#'],
};

/** FSI over FSA, on eleven studs by eleven. */
const MARK = ['FSI', 'FSA']
  .flatMap((word, line) =>
    [...word].flatMap((letter, column) =>
      LETTERS[letter].flatMap((row, y) =>
        [...row].flatMap((c, x) => (c === '#' ? [`M${column * 4 + x} ${line * 6 + y}h1v1h-1z`] : [])),
      ),
    ),
  )
  .join('');

export function Mark({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-1 -1 13 13" aria-hidden shapeRendering="crispEdges">
      <path d="M-1-1h13v13H-1z" fill="var(--mark-back, var(--c1))" />
      <path d={MARK} fill="var(--mark, var(--c5))" />
    </svg>
  );
}

/** "Mosaic" in Arabic, drawn on the same grid. */
export function ArabicWord({ height = 40 }: { height?: number }) {
  return (
    <svg height={height} width={(height * 43.6) / 13.6} viewBox="0 0 43.6 13.6" role="img" aria-label="فسيفسا" fill="currentColor">
      <path d="M1 10h41.6v1.6h-41.6zM0 0h1.6v10.6h-1.6zM42 5h1.6v5.6h-1.6zM5 6h1.6v4.6h-1.6zM28 6h1.6v4.6h-1.6zM12 6h1.6v4.6h-1.6zM35 6h1.6v4.6h-1.6zM32 6h1.6v4.6h-1.6zM9 6h1.6v4.6h-1.6zM24 6h1.6v4.6h-1.6zM16 6h1.6v3.6h-1.6zM19 6h1.6v3.6h-1.6zM39 5h1.6v3.6h-1.6zM17 5h2.6v1.6h-2.6zM40 4h2.6v1.6h-2.6zM17 9h2.6v1.6h-2.6zM40 8h2.6v1.6h-2.6zM17.5 3h1.6v1.6h-1.6zM21 12h1.6v1.6h-1.6zM23 12h1.6v1.6h-1.6zM40.5 2h1.6v1.6h-1.6z" />
    </svg>
  );
}
