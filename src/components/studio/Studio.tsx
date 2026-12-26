'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { Wall } from '@/components/wall/Wall';
import { SECTIONS, SECTIONS_PER_SIDE } from '@/engine/guide';
import { PER_COLOR, type Kit } from '@/engine/kits';
import { getTheme, THEMES, type Theme, type ThemeId } from '@/engine/mosaic';
import { shareImage } from '@/lib/files';
import { wallPicture } from '@/lib/picture';
import { Framer } from './Framer';
import { PhotoPicker } from './PhotoPicker';
import { Pixels } from './Pixels';
import { Retouch } from './Retouch';
import { Tuner } from './Tuner';
import { useStudio } from './useStudio';
import s from './Studio.module.css';

/** Built backgrounds first: they are what surprises people. */
const ORDER: Theme['family'][] = ['graphique', 'tunisie', 'photo'];
const SORTED = ORDER.flatMap((family) => THEMES.filter((t) => t.family === family));

type Tool = 'themes' | 'cadrer' | 'regler' | 'retoucher';
const TOOLS: [Tool, string][] = [
  ['themes', 'Thèmes'],
  ['cadrer', 'Cadrer'],
  ['regler', 'Régler'],
  ['retoucher', 'Retoucher'],
];

export interface Design {
  theme: ThemeId;
  grid: Uint8Array;
}

/** From a photo to a mosaic that can be built with one kit. */
export function Studio({
  kit,
  before,
  actions,
  aside,
}: {
  kit: Kit;
  /** Shown above the photo picker. */
  before: ReactNode;
  /** Bottom bar, once there is something to show. */
  actions: (design: Design) => ReactNode;
  /** Extra block above the themes. */
  aside?: ReactNode;
}) {
  const studio = useStudio();
  const [tool, setTool] = useState<Tool>('themes');
  const [onWall, setOnWall] = useState(true);
  const [zone, setZone] = useState(12);
  const [sharing, setSharing] = useState(false);
  const { grid, theme, photo, frame } = studio;
  const design = useMemo(() => (grid ? { theme, grid } : null), [grid, theme]);

  if (!design || !photo || !frame) {
    return (
      <div className={s.start}>
        <div className={s.before}>{before}</div>
        <PhotoPicker onPick={studio.open} problem={studio.problem} busy={studio.phase === 'loading'} />
      </div>
    );
  }

  const current = getTheme(theme);
  const wall = onWall && tool === 'themes';
  const label = `Votre photo en briques, thème ${current.name}`;
  return (
    <div className={s.studio} data-busy={studio.phase === 'loading'} data-tool={tool}>
      <h1 className="sr">Votre portrait en briques</h1>
      <div className={s.stage}>
        <div className={s.picture}>
          {wall ? (
            <div className={s.window}>
              <Wall eager className={s.wall}>
                <Pixels grid={design.grid} kit={kit} label={label} />
              </Wall>
            </div>
          ) : (
            <span className={`bricks ${s.flat}`}>
              <Pixels grid={design.grid} kit={kit} label={label} />
              {tool === 'retoucher' && (
                <span className={s.zones}>
                  {Array.from({ length: SECTIONS }, (_, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={`Agrandir la colonne ${(i % SECTIONS_PER_SIDE) + 1}, rangée ${Math.floor(i / SECTIONS_PER_SIDE) + 1}`}
                      aria-pressed={i === zone}
                      onClick={() => setZone(i)}
                    />
                  ))}
                </span>
              )}
            </span>
          )}
        </div>
        <div className={s.under}>
          <button type="button" className="btn line tight" aria-pressed={wall} onClick={() => {
              setOnWall(!wall);
              setTool('themes');
            }}>
            {wall ? 'De près' : 'Au mur'}
          </button>
          <button
            type="button"
            className="btn line tight"
            disabled={sharing}
            onClick={async () => {
              setSharing(true);
              try {
                await shareImage(await wallPicture(design.grid, kit.id), 'mon-portrait-en-briques.jpg', 'Mon portrait en briques');
              } finally {
                setSharing(false);
              }
            }}
          >
            {sharing ? 'Un instant…' : 'Partager'}
          </button>
          <label className="btn line tight">
            Autre photo
            <input
              type="file"
              accept="image/*"
              className="sr"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) {
                  setTool('themes');
                  void studio.open(file);
                }
              }}
            />
          </label>
        </div>
      </div>

      <div className={s.panel}>
        {studio.problem && (
          <p className="error" role="alert">
            {studio.problem}
          </p>
        )}
        {aside && <div className={s.aside}>{aside}</div>}
        <div className={s.tabs} role="tablist" aria-label="Atelier">
          {TOOLS.map(([id, name]) => (
            <button key={id} type="button" role="tab" id={`onglet-${id}`} aria-controls="panneau" aria-selected={tool === id} onClick={() => setTool(id)}>
              {name}
            </button>
          ))}
        </div>
        <div id="panneau" role="tabpanel" aria-labelledby={`onglet-${tool}`}>
          {tool === 'themes' && (
            <div className={s.themes}>
              <ul>
                {SORTED.map((t) => (
                  <li key={t.id}>
                    <button type="button" aria-pressed={t.id === theme} onClick={() => studio.setTheme(t.id)} title={t.blurb}>
                      <span className={s.thumb}>{studio.grids[t.id] && <Pixels grid={studio.grids[t.id]!} kit={kit} />}</span>
                      {t.name}
                    </button>
                  </li>
                ))}
              </ul>
              {studio.sample && !studio.sample.hasSubject && current.background && (
                <p className="notice small">
                  Aucune personne trouvée : le sujet est placé dans un médaillon. Pour le détourer vous-même, ouvrez Retoucher, puis Garder ou
                  Effacer.
                </p>
              )}
            </div>
          )}
          {tool === 'cadrer' && <Framer photo={photo} frame={frame} onChange={studio.setFrame} onRecenter={studio.recenter} />}
          {tool === 'regler' && <Tuner value={studio.settings} onChange={studio.setSettings} />}
          {tool === 'retoucher' && (
            <Retouch
              grid={design.grid}
              kit={kit}
              counts={studio.counts}
              cutting={Boolean(current.background)}
              canUndo={studio.canUndo}
              zone={zone}
              onZone={setZone}
              onPaint={studio.paintStud}
              onCut={studio.cutStud}
              onUndo={studio.undo}
            />
          )}
        </div>

        <div className={s.stock}>
          <p>
            <strong>Réalisable avec votre boîte.</strong> Briques utilisées sur les {PER_COLOR} de chaque sachet :
          </p>
          <ul>
            {studio.counts.map((n, i) => (
              <li key={kit.colors[i].hex} aria-label={`${kit.colors[i].name} : ${n}`}>
                <span className="num">{n}</span>
                <i>
                  <b style={{ width: `${(n / PER_COLOR) * 100}%`, backgroundColor: `var(--c${i + 1})` }} />
                </i>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className={s.bar}>{actions(design)}</div>
    </div>
  );
}
