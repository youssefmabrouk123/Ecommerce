import { z } from 'zod';
import { readBody, route } from '@/server/http';
import { requireAdmin } from '@/server/session';
import { getShop, pricesSchema, sellerSchema, setPrices, setSeller } from '@/server/settings';

const schema = z.object({ prices: pricesSchema.optional(), seller: sellerSchema.optional() });

export const PUT = route(async (request: Request) => {
  await requireAdmin();
  const { prices, seller } = await readBody(request, schema);
  if (prices) setPrices(prices);
  if (seller) setSeller(seller);
  return Response.json(getShop());
});
