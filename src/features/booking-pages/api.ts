import { get, put } from '@/services/api/client';

export interface PageSettings {
  /** The last part of the page's address */
  slug: string;
  published: boolean;
  headline: string | null;
  about: string | null;
  accentColor: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
}

export const bookingPagesApi = {
  settings: () => get<{ data: PageSettings }>('/pages/settings').then((r) => r.data),
  saveSettings: (body: PageSettings) => put<{ data: PageSettings }>('/pages/settings', body).then((r) => r.data),
};
