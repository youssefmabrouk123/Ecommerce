import { z } from 'zod';
import { AppError } from '@/server/errors';
import { readBody, route } from '@/server/http';
import { payOnDelivery, refreshPayment, viewOrder } from '@/server/orders';
import { limit, visitor } from '@/server/ratelimit';

type Context = { params: Promise<{ ref: string }> };

export const GET = route(async (request: Request, { params }: Context) => {
  const { ref } = await params;
  const token = new URL(request.url).searchParams.get('t') ?? '';
  limit(`view:${visitor(request)}`, 120, 600);
  if (!viewOrder(ref, token)) throw new AppError('Commande introuvable.', 404);
  await refreshPayment(ref);
  return Response.json(viewOrder(ref, token));
});

const schema = z.object({ token: z.string().max(60), payment: z.literal('livraison') });

export const PATCH = route(async (request: Request, { params }: Context) => {
  const { token } = await readBody(request, schema);
  return Response.json(payOnDelivery((await params).ref, token));
});
