'use client';

import { useEffect, useState } from 'react';
import { Guide } from '@/components/guide/Guide';
import { getKit } from '@/engine/kits';
import { chooseKit } from '@/lib/kit-store';
import { load } from '@/lib/storage';
import type { Progress, Workshop } from '@/shared/types';

/** Opens the guide, with whatever this device knows and the server doesn't yet. */
export function Build({ workshop }: { workshop: Workshop }) {
  const [ready, setReady] = useState<Workshop | null>(null);
  useEffect(() => {
    chooseKit(workshop.kit);
    const project = workshop.project!;
    const local = load<{ grid: string; progress: Progress }>('progress');
    let { progress } = project;
    if (local && local.grid === project.grid && local.progress.seconds >= progress.seconds) {
      const done = [...new Set([...progress.done, ...local.progress.done])].sort((a, b) => a - b);
      progress = { ...local.progress, done };
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the local copy is only readable in the browser
    setReady({ ...workshop, project: { ...project, progress } });
  }, [workshop]);
  if (!ready) return <p style={{ paddingBlock: 48 }}>Ouverture de votre montage…</p>;
  return <Guide workshop={ready} kit={getKit(ready.kit)} />;
}
