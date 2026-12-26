export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly field?: string,
  ) {
    super(message);
  }
}

/** Calls our own server and turns failures into a sentence that can be shown. */
export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: options.method ?? (options.body === undefined ? 'GET' : 'POST'),
      headers: options.body === undefined ? undefined : { 'content-type': 'application/json' },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: 'no-store',
    });
  } catch {
    throw new ApiError('Pas de connexion. Vérifiez votre réseau, puis réessayez.', 0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(data?.error ?? 'Quelque chose a échoué. Réessayez dans un instant.', response.status, data?.field);
  }
  return data as T;
}

export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Quelque chose a échoué. Réessayez dans un instant.';
