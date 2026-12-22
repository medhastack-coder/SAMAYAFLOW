import { get, post, put } from '@/services/api/client';

export interface PageSettings {
  accent: string;
  layout: 'Classic' | 'Split' | 'Minimal';
  headline: string;
  seoTitle: string;
  metaDescription: string;
  showReviews: boolean;
  showGallery: boolean;
  showFaqs: boolean;
  removeBranding: boolean;
  customDomain: string;
}

export interface BookingLink {
  id: string;
  name: string;
  url: string;
  kind: string;
}

export const bookingPagesApi = {
  settings: () => get<PageSettings>('/pages/settings'),
  saveSettings: (body: PageSettings) => put<PageSettings>('/pages/settings', body),
  links: () => get<BookingLink[]>('/pages/links'),
  createLink: () => post<BookingLink>('/pages/links'),
};
