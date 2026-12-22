import axios, { AxiosError } from 'axios';
import { useSessionStore } from '@/stores/session-store';

/** Error shape every feature service and query hook receives. */
export class ApiError extends Error {
  readonly status: number;
  readonly fields?: Record<string, string>;

  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

/**
 * The single Axios instance for the app. Feature services import `api`;
 * components never call it directly and never build URLs themselves.
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api/v1',
  timeout: 15_000,
  headers: { Accept: 'application/json' },
});

api.interceptors.request.use((config) => {
  const { token, customerToken } = useSessionStore.getState();
  // The customer portal signs in separately from staff accounts
  const bearer = config.url?.startsWith('/portal') ? customerToken : token;
  if (bearer) config.headers.Authorization = `Bearer ${bearer}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError<{ message?: string; fields?: Record<string, string> }>) => {
    const status = error.response?.status ?? 0;
    const message =
      error.response?.data?.message ??
      (status === 0 ? 'Could not reach the server. Check your connection.' : 'Something went wrong. Please try again.');
    if (status === 401) useSessionStore.getState().clear();
    return Promise.reject(new ApiError(message, status, error.response?.data?.fields));
  },
);

/** Unwraps `response.data` so services can `return get<T>(...)`. */
export const get = <T>(url: string, params?: object) => api.get<T>(url, { params }).then((r) => r.data);
export const post = <T>(url: string, body?: unknown) => api.post<T>(url, body).then((r) => r.data);
export const put = <T>(url: string, body?: unknown) => api.put<T>(url, body).then((r) => r.data);
export const patch = <T>(url: string, body?: unknown) => api.patch<T>(url, body).then((r) => r.data);
export const del = <T>(url: string) => api.delete<T>(url).then((r) => r.data);
