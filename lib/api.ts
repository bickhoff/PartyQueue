export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Calls the API of this app. Objects are sent as JSON, `FormData` as it is. */
export async function api<T = unknown>(url: string, options: { method?: string; body?: object } = {}): Promise<T> {
  const { method = options.body ? 'POST' : 'GET', body } = options;
  const isForm = body instanceof FormData;
  const response = await fetch(url, {
    method,
    cache: 'no-store',
    headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    body: isForm ? body : body && JSON.stringify(body),
  }).catch(() => {
    throw new ApiError(0, 'Keine Verbindung zum Server');
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, data?.error ?? 'Da ist etwas schiefgelaufen');
  return data as T;
}

export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : 'Unbekannter Fehler');

/** Only paths of this app are followed after the login. */
export const safeNextPath = (next: string | null) => (next && /^\/(?![/\\])/.test(next) ? next : '/admin');
