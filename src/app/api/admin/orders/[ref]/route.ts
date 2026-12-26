import { readBody, route } from '@/server/http';
import { adminOrder, orderPatch, updateOrder } from '@/server/orders';
import { requireAdmin } from '@/server/session';

export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ ref: string }> };

export const GET = route(async (_request: Request, { params }: Context) => {
  await requireAdmin();
  return Response.json(adminOrder((await params).ref));
});

export const PATCH = route(async (request: Request, { params }: Context) => {
  await requireAdmin();
  return Response.json(updateOrder((await params).ref, await readBody(request, orderPatch)));
});
