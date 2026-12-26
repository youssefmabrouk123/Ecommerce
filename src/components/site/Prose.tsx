import type { ReactNode } from 'react';
import s from './Prose.module.css';

/** Plain text pages: help and legal. */
export function Prose({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <article className={`wrap band ${s.page}`}>
      <header>
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </header>
      <div className={s.text}>{children}</div>
    </article>
  );
}
