import { route } from '@/server/http';
import { getShop } from '@/server/settings';

export const dynamic = 'force-dynamic';
export const GET = route(() => Response.json(getShop()));
