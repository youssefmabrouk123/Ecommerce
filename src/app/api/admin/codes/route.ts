import { z } from 'zod';
import { getKit, KITS, type KitId } from '@/engine/kits';
import { createBatch, listBatches, listCodes } from '@/server/codes';
import { csv, readBody, route } from '@/server/http';
import { siteUrl } from '@/server/konnect';
import { requireAdmin } from '@/server/session';
import { showCode } from '@/shared/code';

export const dynamic = 'force-dynamic';

export const GET = route(async (request: Request) => {
  await requireAdmin();
  const query = new URL(request.url).searchParams;
  const batch = Number(query.get('batch')) || undefined;
  const codes = listCodes({ batch, search: query.get('search') ?? '' });
  if (query.get('format') === 'csv') {
    return csv(
      `codes-lot-${batch ?? 'tous'}.csv`,
      ['Code', 'Coffret', 'Lien du QR code', 'État'],
      codes.map((c) => [showCode(c.code), getKit(c.kit).name, `${siteUrl()}/atelier?code=${c.code}`, c.status]),
    );
  }
  return Response.json({ batches: listBatches(), codes, site: siteUrl() });
});

const schema = z.object({
  kit: z.enum(KITS.map((k) => k.id) as [KitId, ...KitId[]]),
  quantity: z.number().int().min(1).max(1000),
  label: z.string().trim().max(60).default(''),
});

export const POST = route(async (request: Request) => {
  await requireAdmin();
  const { kit, quantity, label } = await readBody(request, schema);
  return Response.json(createBatch(kit, quantity, label), { status: 201 });
});
