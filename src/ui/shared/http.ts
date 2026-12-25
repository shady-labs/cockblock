import type { Method } from './contracts';
import type { DemoSource } from './contracts';

export class HttpError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export async function readGuide() {
  const response = await fetch('/docs.md', {credentials: 'omit', redirect: 'error'});
  if (!response.ok) throw new Error('Guide unavailable');
  return response.text();
}

export type Request = <T = void>(path: string, method?: Method, payload?: object, signal?: AbortSignal) => Promise<T>;

export function makeRequest(demo?: DemoSource, visit?: string): Request {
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

// Only send a manually supplied developer key to the same-origin, read-only explorer.
// Reject redirects and omit cookies, including any active administrator session.
export const explorerPaths = ['/v1/monitors', '/v1/servers', '/v1/incidents', '/v1/status-page',
  '/v1/status-page/components', '/v1/webhooks', '/v1/deliveries', '/v1/deployments', '/v1/workspace'] as const;
export async function inspectDeveloperApi(path: string, token: string, signal: AbortSignal): Promise<unknown> {
  const mcp = path === '/mcp';
  if (!mcp && !explorerPaths.some(endpoint => endpoint === path)) throw new Error('Unknown read endpoint.');
  if (!/^dbk_[A-Za-z0-9_-]{43}$/.test(token)) throw new Error('Use a scoped developer key.');
  const response = await fetch(path, {
    credentials: 'omit', redirect: 'error', cache: 'no-store', signal,
    method: mcp ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer '+token, ...(mcp ? {
      'Content-Type': 'application/json', Accept: 'application/json, text/event-stream'
    } : {}) },
    body: mcp ? JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list',params:{}}) : undefined,
  });
  if (!response.ok) throw new Error('HTTP '+response.status+'. Check your key, permissions and request limit.');
  const data = await response.json();
  if (!mcp) return data;
  if (data?.error || !Array.isArray(data?.result?.tools))
    throw new Error('The MCP server could not list tools.');
  return {tools:data.result.tools.map((tool:{name:string})=>tool.name)};
}
