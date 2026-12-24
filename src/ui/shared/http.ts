import type { Method } from './contracts';
import type { createDemo } from '../workspace/demo-model.mjs';

export class HttpError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export type Request = <T = void>(path: string, method?: Method, payload?: object, signal?: AbortSignal) => Promise<T>;

export function makeRequest(demo?: ReturnType<typeof createDemo>, visit?: string): Request {
  return async function request<T>(path: string, method: Method = 'GET', payload?: object, signal?: AbortSignal): Promise<T> {
    if (demo) return structuredClone(demo.request(path, method, payload)) as T;
    const response = await fetch(path, {
      method, credentials: 'same-origin', cache: 'no-store', signal,
      headers: payload === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: payload === undefined ? undefined : JSON.stringify(payload),
    });
    if (visit && [401, 403].includes(response.status) && response.headers.get('x-visit-ended')) {
      location.replace('/admin');
      throw new HttpError(response.status, 'Admin visit ended.');
    }
    const data = response.status !== 204 && response.headers.get('content-type')?.includes('json')
      ? await response.json() : null;
    if (!response.ok) throw new HttpError(response.status, data?.error || 'The request could not be completed.');
    return data as T;
  };
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'The request could not be completed.';
}
