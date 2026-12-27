import axios, { type AxiosAdapter } from 'axios';
import type { MeResponse } from '@/features/auth/api';
import { api } from '@/services/api/client';

/** Addresses the real backend already answers. A final * matches the rest, for example "/auth/*,/me,/me/*,/workspaces,/invitations/*,/team/invitations" */
const LIVE = String(import.meta.env.VITE_LIVE_API ?? '')
  .split(',')
  .map((path) => path.trim())
  .filter(Boolean);

/** Points the shared Axios client at the in-browser mock API. Called once from main.tsx. */
export async function enableMocks() {
  const [{ mockAdapter, mockCookie }, , , , , , , , { team }] = await Promise.all([
    import('./router'),
    import('./handlers/auth'),
    import('./handlers/business'),
    import('./handlers/catalog'),
    import('./handlers/growth'),
    import('./handlers/public'),
    import('./handlers/portal'),
    import('./handlers/admin'),
    import('./db'),
  ]);
  const realAdapter = axios.getAdapter(axios.defaults.adapter);

  const adapter: AxiosAdapter = async (config) => {
    const path = (config.url ?? '').split('?')[0];
    if (!LIVE.some((live) => (live.endsWith('*') ? path.startsWith(live.slice(0, -1)) : path === live))) return mockAdapter(config);
    const res = await realAdapter(config);
    if (config.url === '/auth/logout') mockCookie.set(null);
    if (config.url === '/me') {
      // The remaining mock screens need a demo role, and only know their own demo ids
      const me = (typeof res.data === 'string' ? JSON.parse(res.data) : res.data) as MeResponse;
      const staff = !me.data.permissions.includes('bookings.view');
      mockCookie.set(me.data.permissions.includes('platform.view') ? 'superadmin' : staff ? 'staff' : 'owner');
      if (me.data.providerId) me.data.providerId = team[0].id;
      res.data = me;
    }
    return res;
  };
  api.defaults.adapter = adapter;
}
