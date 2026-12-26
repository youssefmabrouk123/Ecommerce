import { z } from 'zod';
import { KITS, type KitId } from '@/engine/kits';
import { readBody, route } from '@/server/http';
import { requireAdmin } from '@/server/session';
import { getStock, setStock } from '@/server/settings';

const schema = z.object({
  kit: z.enum(KITS.map((k) => k.id) as [KitId, ...KitId[]]),
  units: z.number().int().min(0).max(100_000),
  active: z.boolean(),
});

export const PUT = route(async (request: Request) => {
  await requireAdmin();
  const { kit, units, active } = await readBody(request, schema);
  setStock(kit, units, active);
  return Response.json(getStock());
});
