import { route } from '@/server/http';
import { closeAdmin } from '@/server/session';

export const POST = route(async () => {
  await closeAdmin();
  return Response.json({ ok: true });
});
