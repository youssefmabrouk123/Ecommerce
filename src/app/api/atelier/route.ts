import { z } from 'zod';
import { SECTIONS } from '@/engine/guide';
import { THEMES, type ThemeId } from '@/engine/mosaic';
import { openWorkshop, resumeWorkshop, saveProject } from '@/server/codes';
import { AppError } from '@/server/errors';
import { readBody, route } from '@/server/http';
import { limit, visitor } from '@/server/ratelimit';
import { currentKit, forgetKit, rememberKit } from '@/server/session';

export const dynamic = 'force-dynamic';

/** The workshop open on this device, if any. */
export const GET = route(async () => {
  const code = await currentKit();
  return Response.json({ workshop: code ? resumeWorkshop(code) : null });
});

/** Opens the workshop with the code printed in the box. */
export const POST = route(async (request: Request) => {
  limit(`code:${visitor(request)}`, 12, 600);
  const { code } = await readBody(request, z.object({ code: z.string().max(20) }));
  const workshop = openWorkshop(code);
  await rememberKit(workshop.code);
  return Response.json({ workshop });
});

const section = z.number().int().min(0).max(SECTIONS - 1);
const project = z.object({
  theme: z.enum(THEMES.map((t) => t.id) as [ThemeId, ...ThemeId[]]),
  grid: z.string().regex(/^[0-4]{2500}$/),
  progress: z.object({
    done: z.array(section).max(SECTIONS),
    section,
    step: z.number().int().min(0).max(10),
    mode: z.enum(['couleur', 'ligne']),
    seconds: z.number().int().min(0).max(10_000_000),
  }),
  /** Sections this device has just reopened. */
  undone: z.array(section).max(SECTIONS).default([]),
});

export const PUT = route(async (request: Request) => {
  const code = await currentKit();
  if (!code || !resumeWorkshop(code)) throw new AppError('Entrez votre code pour enregistrer le montage.', 401);
  return Response.json({ project: saveProject(code, await readBody(request, project)) });
});

export const DELETE = route(async () => {
  await forgetKit();
  return Response.json({ workshop: null });
});
