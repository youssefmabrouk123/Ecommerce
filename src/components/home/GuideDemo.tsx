'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Board } from '@/components/guide/Board';
import example from '@/config/exemple.json';
import { plural } from '@/config/format';
import { colorSteps, sectionCells, sectionName } from '@/engine/guide';
import { unpackGrid } from '@/engine/mosaic';
import { useKit } from '@/lib/kit-store';
import s from './GuideDemo.module.css';

const GRID_CELLS = unpackGrid(example.grid)!;
/** The eye and the edge of the chéchia: a section with all five colors. */
const SECTION = 7;

export function GuideDemo() {
  const [kit] = useKit();
  const [step, setStep] = useState(0);
  const cells = useMemo(() => sectionCells(GRID_CELLS, SECTION), []);
  const steps = useMemo(() => colorSteps(cells), [cells]);
  const finished = step >= steps.length;
  const current = finished ? null : steps[step];
  const color = current ? kit.colors[current.color!] : null;

  return (
    <section className={`band ${s.demo}`}>
      <div className={`wrap ${s.grid}`}>
        <div className={s.words}>
          <h2>Un carré après l’autre</h2>
          <p>
            Le tableau est découpé en 25 carrés de dix briques sur dix. Pour chacun, l’atelier vous montre quelles briques poser, couleur par
            couleur. Vous posez, vous touchez le bouton, il passe à la suite.
          </p>
          <p>
            Tout est enregistré. Arrêtez-vous quand vous voulez, reprenez sur un autre téléphone, ou montez à plusieurs avec le même code.
          </p>
          <p className="small quiet">Essayez ici : c’est un vrai carré du portrait affiché en haut de la page.</p>
        </div>
        <div className={s.play}>
          <div className={s.top}>
            <span className="num">Carré {sectionName(SECTION)}</span>
            <ol className={s.dots} aria-label={`Étape ${Math.min(step + 1, steps.length)} sur ${steps.length}`}>
              {steps.map((st, i) => (
                <li key={st.color} data-done={i < step} style={{ background: `var(--c${st.color! + 1})` }} />
              ))}
            </ol>
          </div>
          <Board
            cells={cells}
            kit={kit}
            label={`Carré ${sectionName(SECTION)} du portrait`}
            state={(i) => (cells[i] < (current?.color ?? 9) ? 'placed' : cells[i] === current?.color ? 'target' : 'empty')}
          />
          <div className={s.instruction} aria-live="polite">
            {current && color ? (
              <>
                <span className={s.brick} style={{ background: `var(--c${current.color! + 1})`, color: `var(--on${current.color! + 1})` }}>
                  <b className="num">{current.color! + 1}</b>
                </span>
                <p>
                  <strong>Posez {plural(current.studs.length, 'brique')}</strong>
                  <br />
                  couleur {current.color! + 1}, {color.name}
                </p>
                <button type="button" className="btn" onClick={() => setStep(step + 1)}>
                  C’est posé
                </button>
              </>
            ) : (
              <>
                <p>
                  <strong>Carré terminé.</strong> Plus que 24, avec votre photo cette fois.
                </p>
                <Link href="/essayer" className="btn">
                  Essayer
                </Link>
                <button type="button" className="link" onClick={() => setStep(0)}>
                  Recommencer
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
