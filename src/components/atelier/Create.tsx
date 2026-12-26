'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Pixels } from '@/components/studio/Pixels';
import { Studio, type Design } from '@/components/studio/Studio';
import { plural } from '@/config/format';
import { getKit, type Kit } from '@/engine/kits';
import { getTheme, isThemeId, packGrid, unpackGrid, type ThemeId } from '@/engine/mosaic';
import { api, messageOf } from '@/lib/api';
import { chooseKit } from '@/lib/kit-store';
import { load, save } from '@/lib/storage';
import { NEW_PROGRESS, type Workshop } from '@/shared/types';
import s from './Create.module.css';

/** The studio again, this time in the colors of the box that was opened. */
export function Create({ workshop }: { workshop: Workshop }) {
  const kit = getKit(workshop.kit);
  const router = useRouter();
  const done = workshop.project?.progress.done.length ?? 0;
  const [asked, setAsked] = useState<Design | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  useEffect(() => chooseKit(workshop.kit), [workshop.kit]);

  const start = async (design: Design) => {
    setBusy(true);
    setProblem('');
    try {
      await api('/api/atelier', {
        method: 'PUT',
        body: { theme: design.theme, grid: packGrid(design.grid), progress: NEW_PROGRESS },
      });
      save('draft', null);
      save('progress', null);
      router.push('/atelier/montage');
    } catch (error) {
      setProblem(messageOf(error));
      setBusy(false);
    }
  };
  /** A build already under way is never replaced without asking. */
  const choose = (design: Design) => (done ? setAsked(design) : void start(design));

  return (
    <div className={s.page}>
      <Studio
        kit={kit}
        before={
          <>
            <h1>Choisissez votre photo</h1>
            <p>
              Votre coffret {kit.name} est ouvert. Après la photo viendra le thème. Prenez votre temps : tant que les briques ne sont pas posées, tout
              peut changer.
            </p>
            {done > 0 && (
              <p className="notice">
                {`Un montage est en cours, avec ${plural(done, 'carré')} ${done > 1 ? 'terminés' : 'terminé'}. `}
                <Link href="/atelier/montage" className="link">
                  Le continuer
                </Link>
              </p>
            )}
            {done === 0 && <Draft kit={kit} onUse={choose} busy={busy} />}
          </>
        }
        actions={(design) => (
          <div className={s.bar}>
            <p>
              <strong>Thème {getTheme(design.theme).name}</strong>
              <span>Coffret {kit.name}</span>
            </p>
            <button type="button" className="btn" disabled={busy} onClick={() => choose(design)}>
              {busy ? 'Enregistrement…' : 'Monter ce portrait'}
            </button>
          </div>
        )}
      />
      {problem && (
        <p className={`error ${s.problem}`} role="alert">
          {problem}
        </p>
      )}
      {asked && (
        <Replace
          done={done}
          onCancel={() => setAsked(null)}
          onConfirm={() => {
            setAsked(null);
            void start(asked);
          }}
        />
      )}
    </div>
  );
}

/** The portrait tried before buying, kept on this device. */
function Draft({ kit, onUse, busy }: { kit: Kit; onUse: (design: Design) => void; busy: boolean }) {
  const [draft, setDraft] = useState<Design | null>(null);
  useEffect(() => {
    const kept = load<{ theme: ThemeId; grid: string }>('draft');
    const grid = kept && isThemeId(kept.theme) ? unpackGrid(kept.grid) : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only known in the browser
    if (grid) setDraft({ theme: kept!.theme, grid });
  }, []);
  if (!draft) return null;
  return (
    <div className={s.draft}>
      <span className="bricks">
        <Pixels grid={draft.grid} kit={kit} label="Le portrait que vous avez essayé avant d’acheter" />
      </span>
      <div>
        <p>
          <strong>Vous l’aviez préparé avant d’acheter.</strong> Le voici dans les couleurs de votre coffret.
        </p>
        <button type="button" className="btn line tight" disabled={busy} onClick={() => onUse(draft)}>
          Monter celui-ci
        </button>
      </div>
    </div>
  );
}

function Replace({ done, onCancel, onConfirm }: { done: number; onCancel: () => void; onConfirm: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog ref={dialog} className={s.dialog} onCancel={onCancel} aria-labelledby="remplacer">
      <h2 id="remplacer">Remplacer le montage en cours ?</h2>
      <p>
        {`${plural(done, 'carré')} ${done > 1 ? 'sont déjà terminés' : 'est déjà terminé'}. Il faudra retirer les briques posées et repartir du carré A1.`}
      </p>
      <div className="row">
        <button type="button" className="btn line" onClick={onCancel}>
          Garder le montage
        </button>
        <button type="button" className="btn" onClick={onConfirm}>
          Remplacer
        </button>
      </div>
    </dialog>
  );
}
