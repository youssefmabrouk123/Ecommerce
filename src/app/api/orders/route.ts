import { readBody, route } from '@/server/http';
import { orderSchema, placeOrder } from '@/server/orders';
import { limit, visitor } from '@/server/ratelimit';

export const POST = route(async (request: Request) => {
  limit(`order:${visitor(request)}`, 8, 3600, 'Trop de commandes en peu de temps. Appelez-nous.');
  return Response.json(await placeOrder(await readBody(request, orderSchema)), { status: 201 });
});
