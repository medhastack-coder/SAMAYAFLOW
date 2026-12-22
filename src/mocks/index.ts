import { api } from '@/services/api/client';

/** Points the shared Axios client at the in-browser mock API. Called once from main.tsx. */
export async function enableMocks() {
  const [{ mockAdapter }] = await Promise.all([
    import('./router'),
    import('./handlers/auth'),
    import('./handlers/business'),
    import('./handlers/catalog'),
    import('./handlers/growth'),
    import('./handlers/public'),
    import('./handlers/portal'),
    import('./handlers/admin'),
  ]);
  api.defaults.adapter = mockAdapter;
}
