'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { COLORS, PER_COLOR } from '@/engine/kits';
import { compose, countColors, getTheme, NEUTRAL, THEMES, type Sample, type Settings, type ThemeId } from '@/engine/mosaic';
import { openPhoto, PhotoError, readFrame, type Photo } from '@/engine/photo';
import { autoFrame, type Frame } from '@/engine/vision';

type Paint = Record<number, number>;
interface Edits {
  /** Bricks changed by hand, for each theme. */
  paint: Partial<Record<ThemeId, Paint>>;
  /** Corrections of the cut-out, shared by all themes. */
  subject: Record<number, 0 | 1>;
}
const NO_EDITS: Edits = { paint: {}, subject: {} };

export type Phase = 'empty' | 'loading' | 'ready';

/** Everything between a photo and a mosaic that can be built. */
export function useStudio(firstTheme: ThemeId = 'rayons') {
  const [phase, setPhase] = useState<Phase>('empty');
  const [problem, setProblem] = useState('');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [frame, setFrameState] = useState<Frame | null>(null);
  const [sample, setSample] = useState<Sample | null>(null);
  const [theme, setTheme] = useState<ThemeId>(firstTheme);
  const [settings, setSettings] = useState<Settings>(NEUTRAL);
  const [edits, setEdits] = useState<Edits>(NO_EDITS);
  const [history, setHistory] = useState<Edits[]>([]);
  const [others, setOthers] = useState<Partial<Record<ThemeId, Uint8Array>>>({});
  const turn = useRef(0);

  const open = useCallback(async (source: Blob | string) => {
    const mine = ++turn.current;
    setPhase('loading');
    setProblem('');
    try {
      const next = await openPhoto(source);
      const read = await readFrame(next, next.frame);
      if (mine !== turn.current) return;
      setPhoto(next);
      setFrameState(next.frame);
      setSample(read);
      setSettings(NEUTRAL);
      setEdits(NO_EDITS);
      setHistory([]);
      setPhase('ready');
    } catch (error) {
      if (mine !== turn.current) return;
      setPhase('empty');
      setPhoto(null);
      setProblem(
        error instanceof PhotoError && error.message === 'small'
          ? 'Cette image est trop petite. Choisissez une photo plus grande.'
          : 'Impossible d’ouvrir ce fichier. Choisissez une photo JPG ou PNG.',
      );
    }
  }, []);

  /** Moves or resizes the square kept from the photo; tones are read once it stops moving. */
  const setFrame = useCallback(
    (next: Frame) => {
      setFrameState(next);
      const mine = ++turn.current;
      setTimeout(async () => {
        if (!photo || mine !== turn.current) return;
        const read = await readFrame(photo, next);
        if (mine !== turn.current) return;
        setSample(read);
        // hand-made corrections belong to the previous framing
        setEdits(NO_EDITS);
        setHistory([]);
      }, 260);
    },
    [photo],
  );
  const recenter = useCallback(() => {
    if (photo) setFrame(autoFrame(photo.width, photo.height, photo.faces));
  }, [photo, setFrame]);

  const paint = edits.paint[theme];
  const mosaic = useMemo(
    () => (sample ? compose(sample, getTheme(theme), { settings, subjectEdits: edits.subject, painted: paint }) : null),
    [sample, theme, settings, edits.subject, paint],
  );

  // the other themes follow, one at a time, so sliders stay smooth
  useEffect(() => {
    if (!sample) return;
    let stop = false;
    const queue = THEMES.map((t) => t.id);
    const next = () => {
      const id = queue.shift();
      if (stop || !id) return;
      const { grid } = compose(sample, getTheme(id), { settings, subjectEdits: edits.subject, painted: edits.paint[id] });
      setOthers((all) => ({ ...all, [id]: grid }));
      setTimeout(next, 0);
    };
    const timer = setTimeout(next, 60);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [sample, settings, edits]);

  const counts = useMemo(() => (mosaic ? countColors(mosaic.grid) : new Array<number>(COLORS).fill(0)), [mosaic]);

  const change = (next: Edits) => {
    setHistory((h) => [...h.slice(-59), edits]);
    setEdits(next);
  };
  return {
    phase,
    problem,
    photo,
    frame,
    sample,
    theme,
    settings,
    grid: mosaic?.grid ?? null,
    grids: others,
    counts,
    canUndo: history.length > 0,
    open,
    setFrame,
    recenter,
    setTheme,
    setSettings,
    /** Puts a brick of another color. Returns false when that bag is empty. */
    paintStud(stud: number, color: number): boolean {
      if (!mosaic || mosaic.grid[stud] === color) return true;
      if (counts[color] >= PER_COLOR) return false;
      change({ ...edits, paint: { ...edits.paint, [theme]: { ...paint, [stud]: color } } });
      return true;
    },
    /** Says whether a stud belongs to the person or to the background. */
    cutStud(stud: number, inside: boolean) {
      if (edits.subject[stud] === (inside ? 1 : 0)) return;
      change({ ...edits, subject: { ...edits.subject, [stud]: inside ? 1 : 0 } });
    },
    undo() {
      const last = history[history.length - 1];
      if (!last) return;
      setHistory(history.slice(0, -1));
      setEdits(last);
    },
  };
}
export type StudioState = ReturnType<typeof useStudio>;
