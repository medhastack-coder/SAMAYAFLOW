import type { AxiosAdapter, AxiosResponse } from 'axios';
import { AxiosError } from 'axios';

export interface MockRequest {
  params: Record<string, string>;
  query: Record<string, string>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any;
  token: string | null;
  /** From the X-Workspace-Id header */
  workspaceId: string | null;
  /** From the X-Manage-Token header */
  manageToken: string | null;
}

type Handler = (req: MockRequest) => unknown;
type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** Throw from a handler to answer with an error status, like the real API would. */
export class HttpError extends Error {
  readonly status: number;
  readonly fields?: Record<string, string>;
  readonly code?: string;
  constructor(status: number, message: string, fields?: Record<string, string>, code?: string) {
    super(message);
    this.status = status;
    this.fields = fields;
    this.code = code;
  }
}

/**
 * Stands in for the real API's HttpOnly sign-in cookie. Pages never read it;
 * only this mock server does.
 */
const COOKIE = 'mock-server-role';
export const mockCookie = {
  get: () => localStorage.getItem(COOKIE),
  set: (role: string | null) => (role ? localStorage.setItem(COOKIE, role) : localStorage.removeItem(COOKIE)),
};

const routes: { method: Method; parts: string[]; handler: Handler }[] = [];

export const route = (method: Method, path: string, handler: Handler) =>
  routes.push({ method, parts: path.split('/').filter(Boolean), handler });

function match(method: string, url: string) {
  const parts = url.split('?')[0].split('/').filter(Boolean);
  for (const r of routes) {
    if (r.method !== method || r.parts.length !== parts.length) continue;
    const params: Record<string, string> = {};
    const ok = r.parts.every((p, i) => {
      if (p.startsWith(':')) return (params[p.slice(1)] = decodeURIComponent(parts[i])), true;
      return p === parts[i];
    });
    if (ok) return { handler: r.handler, params };
  }
  return null;
}

export const mockAdapter: AxiosAdapter = async (config) => {
  // Simulated network latency so loading states are visible
  await new Promise((r) => setTimeout(r, 180 + Math.random() * 260));
  const method = (config.method ?? 'get').toUpperCase();
  const url = config.url ?? '/';
  const found = match(method, url);
  const auth = String(config.headers?.Authorization ?? '');
  const req: MockRequest = {
    params: found?.params ?? {},
    query: Object.fromEntries(Object.entries(config.params ?? {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])),
    body: typeof config.data === 'string' && config.data ? JSON.parse(config.data) : (config.data ?? {}),
    token: auth.startsWith('Bearer ') ? auth.slice(7) : mockCookie.get() && `mock.${mockCookie.get()}`,
    workspaceId: config.headers?.['X-Workspace-Id'] ? String(config.headers['X-Workspace-Id']) : null,
    manageToken: config.headers?.['X-Manage-Token'] ? String(config.headers['X-Manage-Token']) : null,
  };

  const respond = (status: number, data: unknown): AxiosResponse => ({
    data: data === undefined ? null : structuredClone(data),
    status,
    statusText: String(status),
    headers: {},
    config,
  });

  try {
    if (!found) throw new HttpError(404, `No mock route for ${method} ${url}`);
    return respond(200, found.handler(req));
  } catch (e) {
    const err = e instanceof HttpError ? e : new HttpError(500, (e as Error).message);
    const res = respond(err.status, { message: err.message, fields: err.fields, code: err.code });
    throw new AxiosError(err.message, String(err.status), config, null, res);
  }
};
