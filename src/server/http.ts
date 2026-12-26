import type { z } from 'zod';
import { AppError } from './errors';

const MAX_BODY = 64 * 1024;

/** Turns errors into short JSON answers the pages can show. */
export function route<A extends unknown[]>(handler: (...args: A) => Promise<Response> | Response) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof AppError) {
        return Response.json({ error: error.message, field: error.field }, { status: error.status });
      }
      console.error(error);
      return Response.json({ error: 'Quelque chose a échoué de notre côté. Réessayez dans un instant.' }, { status: 500 });
    }
  };
}

/** Reads a JSON body sent by our own pages, and checks it. */
export async function readBody<S extends z.ZodType>(request: Request, schema: S): Promise<z.output<S>> {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (origin && host && new URL(origin).host !== host) throw new AppError('Requête refusée.', 403);
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new AppError('Requête refusée.', 415);
  const text = await request.text();
  if (text.length > MAX_BODY) throw new AppError('Envoi trop volumineux.', 413);
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new AppError('Requête illisible.');
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new AppError(issue.message, 422, issue.path.join('.'));
  }
  return parsed.data;
}

export function csv(name: string, header: string[], rows: (string | number | null)[][]): Response {
  const cell = (value: string | number | null) => {
    let text = String(value ?? '');
    // a leading = + - @ would be run as a formula by a spreadsheet
    if (typeof value === 'string' && /^[=+\-@\t]/.test(text)) text = `'${text}`;
    return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const body = [header, ...rows].map((row) => row.map(cell).join(';')).join('\r\n');
  return new Response(`\uFEFF${body}`, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${name}"`,
      'cache-control': 'no-store',
    },
  });
}
