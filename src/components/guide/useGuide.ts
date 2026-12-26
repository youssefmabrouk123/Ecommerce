'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { colorSteps, rowSteps, sectionCells, SECTIONS } from '@/engine/guide';
import { unpackGrid } from '@/engine/mosaic';
import { api, ApiError } from '@/lib/api';
import { save } from '@/lib/storage';
import type { GuideMode, Progress, Project } from '@/shared/types';

export type Saving = 'saved' | 'saving' | 'offline';
const IDLE = 120;

/** Where the builder is, and how it is saved. */
export function useGuide(project: Project) {
  const [progress, setProgress] = useState<Progress>(project.progress);
  const [saving, setSaving] = useState<Saving>('saved');
  const [justDone, setJustDone] = useState(false);
  const undone = useRef<number[]>([]);
  const latest = useRef(progress);
  const lastTouch = useRef(0);
  const grid = useMemo(() => unpackGrid(project.grid)!, [project.grid]);

  const cells = useMemo(() => sectionCells(grid, progress.section), [grid, progress.section]);
  const steps = useMemo(() => (progress.mode === 'couleur' ? colorSteps(cells) : rowSteps()), [cells, progress.mode]);
  const step = Math.min(progress.step, steps.length - 1);

  const push = useCallback(async () => {
    setSaving('saving');
    const reopened = undone.current;
    undone.current = [];
    try {
      const { project: merged } = await api<{ project: Project }>('/api/atelier', {
        method: 'PUT',
        body: { theme: project.theme, grid: project.grid, progress: latest.current, undone: reopened },
      });
      // sections finished by someone else with the same code
      setProgress((p) => {
        const mine = p.done.filter((s) => !merged.progress.done.includes(s));
        const all = [...merged.progress.done, ...mine].filter((s) => !undone.current.includes(s)).sort((a, b) => a - b);
        return all.join() === p.done.join() ? p : { ...p, done: all };
      });
      setSaving('saved');
    } catch (error) {
      undone.current = [...reopened, ...undone.current];
      setSaving(error instanceof ApiError && error.status === 0 ? 'offline' : 'saved');
    }
  }, [project.theme, project.grid]);

  // keep a copy here at once, and on the server when the builder pauses
  useEffect(() => {
    latest.current = progress;
    save('progress', { grid: project.grid, progress });
    const timer = setTimeout(push, 900);
    return () => clearTimeout(timer);
  }, [progress, project.grid, push]);

  useEffect(() => {
    const retry = () => void push();
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [push]);

  const change = (next: Partial<Progress>) => {
    const now = Date.now() / 1000;
    const spent = lastTouch.current ? Math.min(IDLE, now - lastTouch.current) : 0;
    lastTouch.current = now;
    setProgress((p) => ({ ...p, ...next, seconds: Math.round(p.seconds + spent) }));
  };

  const nextOpen = (from: number, done: number[]) => {
    for (let i = 1; i <= SECTIONS; i++) {
      const s = (from + i) % SECTIONS;
      if (!done.includes(s)) return s;
    }
    return from;
  };
  const finished = progress.done.length === SECTIONS;

  return {
    grid,
    progress,
    saving,
    cells,
    steps,
    step,
    finished,
    /** The section on screen has just been completed. */
    justDone,
    upcoming: nextOpen(progress.section, progress.done),
    next() {
      if (step < steps.length - 1) return change({ step: step + 1 });
      const done = [...new Set([...progress.done, progress.section])].sort((a, b) => a - b);
      undone.current = undone.current.filter((s) => s !== progress.section);
      change({ done, step: 0 });
      setJustDone(true);
    },
    back() {
      if (justDone) {
        undone.current.push(progress.section);
        change({ done: progress.done.filter((s) => s !== progress.section), step: steps.length - 1 });
        setJustDone(false);
      } else if (step > 0) change({ step: step - 1 });
    },
    go(section: number) {
      setJustDone(false);
      change({ section, step: 0 });
    },
    /** Takes a finished section back to its first step. */
    reopen(section: number) {
      undone.current.push(section);
      setJustDone(false);
      change({ section, step: 0, done: progress.done.filter((s) => s !== section) });
    },
    setMode(mode: GuideMode) {
      change({ mode, step: 0 });
    },
  };
}
export type GuideState = ReturnType<typeof useGuide>;
