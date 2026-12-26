import { route } from '@/server/http';
import { dropUnpaid } from '@/server/orders';
import { requireAdmin } from '@/server/session';
import { getSummary } from '@/server/summary';

export const dynamic = 'force-dynamic';
export const GET = route(async () => {
  await requireAdmin();
  await dropUnpaid();
  return Response.json(getSummary());
});
