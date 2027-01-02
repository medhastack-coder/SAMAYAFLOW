import axios, { type AxiosAdapter } from 'axios';
import type { MeResponse } from '@/features/auth/api';
import { api } from '@/services/api/client';

/** Addresses the real backend already answers. A final * matches the rest, for example "/auth/*,/me". A leading ! keeps an address on mock data */
const PATHS = String(import.meta.env.VITE_LIVE_API ?? '')
  .split(',')
  .map((path) => path.trim())
  .filter(Boolean);

const matches = (rule: string, path: string) => (rule.endsWith('*') ? path.startsWith(rule.slice(0, -1)) : path === rule);
const isLive = (path: string) => PATHS.some((p) => matches(p, path)) && !PATHS.some((p) => p.startsWith('!') && matches(p.slice(1), path));

/** Points the shared Axios client at the in-browser mock API. Called once from main.tsx. */
export async function enableMocks() {
  const [{ mockAdapter, mockCookie }] = await Promise.all([
    import('./router'),
    import('./handlers/auth'),
    import('./handlers/bookings'),
    import('./handlers/business'),
    import('./handlers/catalog'),
    import('./handlers/growth'),
    import('./handlers/public'),
    import('./handlers/portal'),
    import('./handlers/admin'),
  ]);
  const realAdapter = axios.getAdapter(axios.defaults.adapter);

  const adapter: AxiosAdapter = async (config) => {
    const path = (config.url ?? '').split('?')[0];
    // Links from bookings made on demo data
    const demoLink = String(config.headers?.['X-Manage-Token'] ?? '').startsWith('demo-');
    if (!isLive(path) || demoLink) return mockAdapter(config);
    const res = await realAdapter(config);
    if (config.url === '/auth/logout') mockCookie.set(null);
    if (config.url === '/me') {
      // The remaining mock screens need a demo role
      const me = (typeof res.data === 'string' ? JSON.parse(res.data) : res.data) as MeResponse;
      const staff = !me.data.permissions.includes('bookings.view');
      mockCookie.set(me.data.permissions.includes('platform.view') ? 'superadmin' : staff ? 'staff' : 'owner');
    }
    return res;
  };
  api.defaults.adapter = adapter;
}
