import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useSessionStore } from '@/stores/session-store';

/** Error shape every feature service and query hook receives. */
export class ApiError extends Error {
  readonly status: number;
  /** First message for each field, on a 422 */
  readonly fields?: Record<string, string>;
  /** Stable name for the problem, such as "slot_unavailable" */
  readonly code?: string;

  constructor(message: string, status: number, fields?: Record<string, string>, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
    this.code = code;
  }
}

interface ErrorBody {
  message?: string;
  code?: string;
  errors?: Record<string, string[]>;
  /** Older mock handlers still answer with this */
  fields?: Record<string, string>;
}

const baseURL = import.meta.env.VITE_API_URL ?? '/api/v1';

/**
 * The single Axios instance for the app. Feature services import `api`;
 * components never call it directly and never build URLs themselves.
 */
export const api = axios.create({
  baseURL,
  timeout: 15_000,
  headers: { Accept: 'application/json' },
  // Send the sign-in cookie, and copy the XSRF-TOKEN cookie into a header
  withCredentials: true,
  withXSRFToken: true,
});

api.interceptors.request.use((config) => {
  const { workspaceId, customerToken } = useSessionStore.getState();
  if (config.url?.startsWith('/portal')) {
    // The customer portal signs in separately from staff accounts
    if (customerToken) config.headers.Authorization = `Bearer ${customerToken}`;
  } else if (workspaceId && !config.headers.has('X-Workspace-Id') && !/^\/(public|auth)\b/.test(config.url ?? '')) {
    config.headers.set('X-Workspace-Id', workspaceId);
  }
  return config;
});

const refreshCsrfCookie = () => axios.get(new URL('/sanctum/csrf-cookie', new URL(baseURL, window.location.origin)).href, { withCredentials: true });

type Retryable = InternalAxiosRequestConfig & { csrfRetried?: boolean };

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError<ErrorBody>) => {
    const status = error.response?.status ?? 0;
    const config = error.config as Retryable | undefined;
    // 419 means the CSRF cookie is missing or old. Nothing was changed, so get a new one and try once more.
    if (status === 419 && config && !config.csrfRetried) {
      config.csrfRetried = true;
      await refreshCsrfCookie();
      return api.request(config);
    }

    const body = error.response?.data;
    const message = body?.message ?? (status === 0 ? 'Could not reach the server. Check your connection.' : 'Something went wrong. Please try again.');
    // A wrong password or a customer's old link also answers 401, but nobody is signed out by that
    if (status === 401 && (body?.code ?? 'unauthenticated') === 'unauthenticated') useSessionStore.getState().clear();
    const fields = body?.errors ? Object.fromEntries(Object.entries(body.errors).map(([name, messages]) => [name, messages[0]])) : body?.fields;
    return Promise.reject(new ApiError(message, status, fields, body?.code));
  },
);

/** Unwraps `response.data` so services can `return get<T>(...)`. */
export const get = <T>(url: string, params?: object, headers?: Record<string, string>) => api.get<T>(url, { params, headers }).then((r) => r.data);
export const post = <T>(url: string, body?: unknown, headers?: Record<string, string>) => api.post<T>(url, body, { headers }).then((r) => r.data);
export const put = <T>(url: string, body?: unknown) => api.put<T>(url, body).then((r) => r.data);
export const patch = <T>(url: string, body?: unknown) => api.patch<T>(url, body).then((r) => r.data);
export const del = <T>(url: string) => api.delete<T>(url).then((r) => r.data);
