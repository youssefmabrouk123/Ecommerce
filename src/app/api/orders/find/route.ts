import { z } from 'zod';
import { readBody, route } from '@/server/http';
import { findOrder } from '@/server/orders';
import { limit, visitor } from '@/server/ratelimit';

const schema = z.object({ ref: z.string().max(20), phone: z.string().max(30) });

export const POST = route(async (request: Request) => {
  limit(`find:${visitor(request)}`, 15, 900);
  const { ref, phone } = await readBody(request, schema);
  return Response.json(findOrder(ref, phone));
});
