import { z } from 'zod';
import { AppError } from '@/server/errors';
import { readBody, route } from '@/server/http';
import { limit, visitor } from '@/server/ratelimit';
import { adminReady, isAdminPassword, openAdmin } from '@/server/session';

export const POST = route(async (request: Request) => {
  limit(`admin:${visitor(request)}`, 6, 900);
  const { password } = await readBody(request, z.object({ password: z.string().max(200) }));
  if (!adminReady()) throw new AppError('Définissez ADMIN_PASSWORD (10 caractères ou plus) sur le serveur.', 503);
  if (!isAdminPassword(password)) throw new AppError('Mot de passe incorrect.', 401);
  await openAdmin();
  return Response.json({ ok: true });
});
