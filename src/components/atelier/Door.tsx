'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Pixels } from '@/components/studio/Pixels';
import { plural } from '@/config/format';
import { SECTIONS } from '@/engine/guide';
import { getKit } from '@/engine/kits';
import { getTheme, unpackGrid } from '@/engine/mosaic';
import { api, messageOf } from '@/lib/api';
import { chooseKit, useKit } from '@/lib/kit-store';
import type { Qr } from '@/lib/qr';
import { cleanCode, CODE_LENGTH, isWellFormed, showCode } from '@/shared/code';
import type { Workshop } from '@/shared/types';
import { KitCard } from './KitCard';
import s from './Door.module.css';

const EXAMPLE = 'ABCD2345';

/** Where a kit code opens the workshop. */
export function Door({ open, scanned }: { open: Workshop | null; scanned: string }) {
  const [workshop, setWorkshop] = useState(open);
  return workshop ? <Inside workshop={workshop} onLeave={() => setWorkshop(null)} /> : <Entry scanned={scanned} onOpen={setWorkshop} />;
}

function Entry({ scanned, onOpen }: { scanned: string; onOpen: (workshop: Workshop) => void }) {
  const [kit] = useKit();
  const router = useRouter();
  const [code, setCode] = useState(scanned);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const tried = useRef(false);

  const enter = useCallback(
    async (value: string) => {
      if (!isWellFormed(value)) {
        setProblem(
          value.length < CODE_LENGTH
            ? `Le code compte ${CODE_LENGTH} caractères.`
            : 'Un caractère ne correspond pas. Comparez avec la carte : il n’y a ni zéro, ni un, ni la lettre O.',
        );
        return;
      }
      setBusy(true);
      setProblem('');
      try {
        const { workshop } = await api<{ workshop: Workshop }>('/api/atelier', { body: { code: value } });
        chooseKit(workshop.kit);
        if (workshop.project) {
          onOpen(workshop);
          window.history.replaceState(null, '', '/atelier');
        } else router.push('/atelier/creer');
      } catch (error) {
        setProblem(messageOf(error));
        setBusy(false);
      }
    },
    [onOpen, router],
  );

  // the QR code on the card brings the code with it
  useEffect(() => {
    if (!scanned || tried.current) return;
    tried.current = true;
    void enter(scanned);
  }, [scanned, enter]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void enter(code);
  };
  return (
    <div className={s.door}>
      <form className={s.form} onSubmit={submit} noValidate>
        <h1>Entrez votre code</h1>
        <p>Il est imprimé sur la carte, dans votre coffret. Il ouvre l’atelier dans vos couleurs.</p>
        <div className="field">
          <label htmlFor="code">Code du coffret</label>
          <small id="code-hint">{CODE_LENGTH} lettres et chiffres</small>
          <input
            id="code"
            className={`input num ${s.code}`}
            value={showCode(code)}
            onChange={(e) => {
              setCode(cleanCode(e.target.value));
              setProblem('');
            }}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            disabled={busy}
            aria-invalid={problem ? true : undefined}
            aria-describedby={problem ? 'code-hint code-error' : 'code-hint'}
          />
          {problem && (
            <p className="error" id="code-error" role="alert">
              {problem}
            </p>
          )}
        </div>
        <button type="submit" className="btn" disabled={busy || code.length === 0}>
          {busy ? 'Ouverture…' : 'Ouvrir l’atelier'}
        </button>
        <p className="small">
          Pas encore de coffret ?{' '}
          <Link href="/essayer" className="link">
            Essayez votre photo gratuitement
          </Link>
        </p>
      </form>
      <div className={s.card} aria-hidden>
        <KitCard kit={kit.id} code={EXAMPLE} address="fsifsa.tn/atelier" qr={FAKE_QR} />
      </div>
    </div>
  );
}

function Inside({ workshop, onLeave }: { workshop: Workshop; onLeave: () => void }) {
  const kit = getKit(workshop.kit);
  const { project } = workshop;
  const grid = useMemo(() => (project ? unpackGrid(project.grid) : null), [project]);
  const done = project?.progress.done.length ?? 0;
  const [problem, setProblem] = useState('');
  useEffect(() => chooseKit(workshop.kit), [workshop.kit]);

  const leave = async () => {
    try {
      await api('/api/atelier', { method: 'DELETE' });
      window.history.replaceState(null, '', '/atelier');
      onLeave();
    } catch (error) {
      setProblem(messageOf(error));
    }
  };
  return (
    <div className={s.inside}>
      {grid && (
        <div className={s.picture}>
          <span className="bricks">
            <Pixels grid={grid} kit={kit} label={`Votre portrait, thème ${getTheme(project!.theme).name}`} />
          </span>
        </div>
      )}
      <div className={s.form}>
        <h1>{done === SECTIONS ? 'Votre tableau est terminé' : done ? 'On reprend ?' : 'Tout est prêt'}</h1>
        <p>
          {grid
            ? done === SECTIONS
              ? 'Avec les mêmes briques, vous pouvez en monter un autre.'
              : done
                ? `${plural(done, 'carré')} sur ${SECTIONS} ${done > 1 ? 'sont montés' : 'est monté'}. Tout est resté comme vous l’aviez laissé.`
                : 'Votre portrait est choisi, il ne reste qu’à poser les briques.'
            : `Votre coffret ${kit.name} attend sa photo.`}
        </p>
        <div className={s.choices}>
          {grid && (
            <Link href="/atelier/montage" className="btn">
              {done === SECTIONS ? 'Revoir le tableau' : done ? 'Continuer le montage' : 'Commencer le montage'}
            </Link>
          )}
          <Link href="/atelier/creer" className={grid ? 'btn line' : 'btn'}>
            {grid ? 'Choisir une autre photo' : 'Choisir ma photo'}
          </Link>
        </div>
        <p className="small">
          Coffret {kit.name}, code <span className={`num ${s.inline}`}>{showCode(workshop.code)}</span>.{' '}
          <button type="button" className="link" onClick={leave}>
            Entrer un autre code
          </button>
        </p>
        {problem && (
          <p className="error" role="alert">
            {problem}
          </p>
        )}
      </div>
    </div>
  );
}

/** Looks like a QR code but leads nowhere: this card is only a drawing. */
const FAKE_QR: Qr = (() => {
  const size = 25;
  let path = '';
  const finder = (x: number, y: number) => {
    const [dx, dy] = [Math.min(x, size - 1 - x), Math.min(y, size - 1 - y)];
    if (dx > 7 || dy > 7 || (x > 7 && y > 7)) return null;
    if (dx === 7 || dy === 7) return false;
    const ring = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
    return ring === 3 || ring < 2;
  };
  let seed = 7;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      if (finder(x, y) ?? seed % 2048 > 1030) path += `M${x} ${y}h1v1h-1z`;
    }
  }
  return { size, path };
})();
