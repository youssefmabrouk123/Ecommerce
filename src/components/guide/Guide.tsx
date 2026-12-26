'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Wall } from '@/components/wall/Wall';
import { Pixels } from '@/components/studio/Pixels';
import { plural } from '@/config/format';
import { builtEdges, runs, sectionName, sectionOrigin, SECTION_STUDS, SECTIONS, spoken } from '@/engine/guide';
import { SECTION, STUDS, type Kit } from '@/engine/kits';
import { shareImage } from '@/lib/files';
import { wallPicture } from '@/lib/picture';
import type { Workshop } from '@/shared/types';
import { Board, type StudState } from './Board';
import { Plan } from './Plan';
import { useScreenOn, useVoice } from './useDevice';
import { useGuide } from './useGuide';
import s from './Guide.module.css';

export function Guide({ workshop, kit }: { workshop: Workshop; kit: Kit }) {
  const guide = useGuide(workshop.project!);
  const { progress, cells, steps, step, grid } = guide;
  const [started, setStarted] = useState(progress.seconds > 0 || progress.done.length > 0 || progress.step > 0);
  const [planOpen, setPlanOpen] = useState(false);
  const current = steps[step];
  const name = sectionName(progress.section);
  const reviewing = guide.justDone || progress.done.includes(progress.section);

  const words =
    guide.finished && reviewing
      ? 'Le tableau est terminé. Bravo !'
      : reviewing
        ? `Carré ${name} terminé.`
        : current.color !== null
          ? `Posez ${plural(current.studs.length, 'brique')}, couleur ${current.color + 1}, ${kit.colors[current.color].name}.`
          : `Ligne ${current.row! + 1}. ${spoken(cells, current.row!, kit)}.`;
  const voice = useVoice(words);
  useScreenOn();

  if (guide.finished && reviewing) return <Finished grid={grid} kit={kit} onBack={guide.back} />;
  if (!started) return <Prepare kit={kit} onStart={() => setStarted(true)} />;

  const state = (stud: number): StudState => {
    if (reviewing) return 'placed';
    if (current.color !== null) return cells[stud] < current.color ? 'placed' : cells[stud] === current.color ? 'target' : 'empty';
    const row = Math.floor(stud / SECTION);
    return row < current.row! ? 'placed' : row === current.row ? 'target' : 'empty';
  };
  const inPlace = reviewing ? 0 : cells.filter((_, stud) => state(stud) === 'placed').length;
  const bricks = progress.done.length * SECTION_STUDS + inPlace;
  const { column, row } = sectionOrigin(progress.section);

  return (
    <div className={s.guide}>
      <div className={s.status}>
        <div className={s.meter} role="progressbar" aria-valuenow={bricks} aria-valuemin={0} aria-valuemax={STUDS} aria-label="Avancement">
          <i style={{ width: `${(bricks / STUDS) * 100}%` }} />
        </div>
        <p>
          <span>
            {bricks.toLocaleString('fr-FR')} briques sur {STUDS.toLocaleString('fr-FR')}
          </span>
          <span className={s.saving} data-state={guide.saving}>
            {guide.saving === 'offline' ? 'Hors ligne, gardé sur cet appareil' : guide.saving === 'saving' ? 'Enregistrement…' : 'Enregistré'}
          </span>
        </p>
      </div>

      <div className={s.board}>
        <div className={s.head}>
          <h1 className="num">Carré {name}</h1>
          <button type="button" className={s.map} onClick={() => setPlanOpen(true)}>
            <Plan small grid={grid} kit={kit} done={progress.done} section={progress.section} />
            <span>Plan</span>
          </button>
        </div>
        <Board
          key={progress.section}
          cells={cells}
          state={state}
          kit={kit}
          edges={builtEdges(grid, progress.section, progress.done)}
          rowMark={!reviewing && current.row !== null ? current.row : null}
          label={`Carré ${name}. ${words}`}
        />
      </div>

      <div className={s.side}>
        <div className={s.instruction} aria-live="polite">
          {reviewing ? (
            <div className={s.review}>
              <p>
                <strong>Carré {name} terminé.</strong> Comparez avec votre plaque avant de continuer.
              </p>
              <p className="quiet">{remaining(progress.done.length, progress.seconds)}</p>
            </div>
          ) : current.color !== null ? (
            <>
              <span className={s.brick} style={{ background: `var(--c${current.color + 1})`, color: `var(--on${current.color + 1})` }}>
                <b className="num">{current.color + 1}</b>
              </span>
              <p>
                <strong>Posez {plural(current.studs.length, 'brique')}</strong>
                <span>{kit.colors[current.color].name}</span>
              </p>
            </>
          ) : (
            <div className={s.runs}>
              <strong>Ligne {current.row! + 1}</strong>
              <ol>
                {runs(cells, current.row!).map(([color, count], i) => (
                  <li key={i} aria-label={`${count} ${kit.colors[color].name}`}>
                    <span className="num">{count}</span>
                    <b className="num" style={{ background: `var(--c${color + 1})`, color: `var(--on${color + 1})` }}>
                      {color + 1}
                    </b>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        <div className={s.buttons}>
          <button type="button" className="btn line" onClick={guide.back} disabled={!guide.justDone && step === 0}>
            Retour
          </button>
          {reviewing ? (
            <button type="button" className="btn" onClick={() => guide.go(guide.upcoming)}>
              Carré suivant, {sectionName(guide.upcoming)}
            </button>
          ) : (
            <button type="button" className="btn" onClick={guide.next}>
              C’est posé
            </button>
          )}
        </div>
        {reviewing && !guide.justDone && (
          <button type="button" className="link" onClick={() => guide.reopen(progress.section)}>
            Refaire ce carré
          </button>
        )}

        <p className={`small ${s.where}`}>
          Sur la plaque : colonnes {column} à {column + SECTION - 1}, rangées {row} à {row + SECTION - 1}, en partant du coin en haut à gauche.
        </p>

        <div className={s.options}>
          <div className={s.modes} role="group" aria-label="Façon de monter">
            {(
              [
                ['couleur', 'Par couleur'],
                ['ligne', 'Par ligne'],
              ] as const
            ).map(([mode, text]) => (
              <button key={mode} type="button" aria-pressed={progress.mode === mode} onClick={() => guide.setMode(mode)}>
                {text}
              </button>
            ))}
          </div>
          {voice.available && (
            <button type="button" className={s.voice} aria-pressed={voice.on} onClick={voice.toggle}>
              {voice.on ? 'Couper la voix' : 'Lire à voix haute'}
            </button>
          )}
        </div>
      </div>

      {planOpen && (
        <Plan
          grid={grid}
          kit={kit}
          done={progress.done}
          section={progress.section}
          onClose={() => setPlanOpen(false)}
          onPick={(section) => {
            guide.go(section);
            setPlanOpen(false);
          }}
        />
      )}
    </div>
  );
}

function remaining(done: number, seconds: number): string {
  const left = SECTIONS - done;
  const text = `Encore ${plural(left, 'carré')}`;
  if (done < 2 || seconds < 120) return `${text}.`;
  const minutes = ((seconds / done) * left) / 60;
  const time = minutes < 50 ? `${Math.max(5, Math.round(minutes / 5) * 5)} minutes` : `${(Math.round(minutes / 30) / 2).toLocaleString('fr-FR')} h`;
  return `${text}, à peu près ${time} à votre rythme.`;
}

function Prepare({ kit, onStart }: { kit: Kit; onStart: () => void }) {
  return (
    <div className={s.prepare}>
      <h1>Avant la première brique</h1>
      <ol>
        <li>
          <h2>Posez la plaque à plat</h2>
          <p>Le coin en haut à gauche est le carré A1. C’est par là qu’on commence.</p>
        </li>
        <li>
          <h2>Versez chaque sachet dans un bol</h2>
          <p>Gardez son numéro à côté : l’atelier vous parlera toujours de la couleur 1, 2, 3, 4 ou 5.</p>
          <ul className={s.bags}>
            {kit.colors.map((color, i) => (
              <li key={color.hex}>
                <span style={{ background: `var(--c${i + 1})`, color: `var(--on${i + 1})` }}>
                  <b className="num">{i + 1}</b>
                </span>
                {color.name}
              </li>
            ))}
          </ul>
        </li>
        <li>
          <h2>Appuyez bien</h2>
          <p>Une brique bien posée ne bouge plus. L’outil sert à en retirer une sans abîmer les voisines.</p>
        </li>
      </ol>
      <button type="button" className="btn" onClick={onStart}>
        Commencer par le carré A1
      </button>
    </div>
  );
}

function Finished({ grid, kit, onBack }: { grid: Uint8Array; kit: Kit; onBack: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className={s.finished}>
      <div className={s.trophy}>
        <Wall eager className={s.wall}>
          <Pixels grid={grid} kit={kit} label="Votre tableau terminé, au mur" />
        </Wall>
      </div>
      <div className={s.bravo}>
        <h1>2 500 briques. Bravo !</h1>
        <p>Clipsez le cadre, trouvez le mur, et montrez-le à la personne qui est dessus.</p>
        <div className="row">
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await shareImage(await wallPicture(grid, kit.id), 'mon-tableau-en-briques.jpg', 'Mon tableau en 2 500 briques est terminé');
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? 'Un instant…' : 'Partager'}
          </button>
          <Link href="/atelier/creer" className="btn line">
            Recommencer avec une autre photo
          </Link>
        </div>
        <button type="button" className="link" onClick={onBack}>
          Revenir au dernier carré
        </button>
      </div>
    </div>
  );
}
