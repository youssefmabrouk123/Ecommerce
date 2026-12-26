import { z } from 'zod';
import { setBlocked } from '@/server/codes';
import { readBody, route } from '@/server/http';
import { requireAdmin } from '@/server/session';

export const PATCH = route(async (request: Request, { params }: { params: Promise<{ code: string }> }) => {
  await requireAdmin();
  const { blocked } = await readBody(request, z.object({ blocked: z.boolean() }));
  setBlocked((await params).code, blocked);
  return Response.json({ ok: true });
});
