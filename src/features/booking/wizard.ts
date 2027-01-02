import { useCallback, useState } from 'react';
import { detectedTimeZone } from '@/lib/format';
import type { Hold, PublicBooking, PublicPage, PublicProvider, PublicService, SlotSearch } from './api';

export const STEPS = ['Service', 'Provider', 'Date & time', 'Details', 'Done'] as const;
export const STEP = { service: 0, provider: 1, datetime: 2, details: 3, done: 4 } as const;

export interface Details {
  name: string;
  email: string;
  phone: string;
  notes: string;
  guests: string[];
  marketing: boolean;
}

export interface WizardState {
  step: number;
  /** 1 when moving forward, -1 when moving back; drives the slide direction */
  dir: 1 | -1;
  service: PublicService | null;
  minutes: number | null;
  locationId: string | null;
  /** "any" lets the business choose whoever is free */
  provider: PublicProvider | 'any' | null;
  /** YYYY-MM-DD in `tz` */
  date: string | null;
  /** ISO start time */
  startAt: string | null;
  hour12: boolean;
  tz: string;
  /** The time kept for this visitor, and the search it was made for */
  hold: (Hold & { search: string }) | null;
  details: Details | null;
  booking: (PublicBooking & { manageToken: string }) | null;
}

export const providersFor = (page: PublicPage, service: PublicService, locationId: string | null) =>
  page.providers.filter((p) => service.providerIds.includes(p.id) && (!locationId || p.locationIds.includes(locationId)));

const onlyOne = <T>(list: T[]) => (list.length === 1 ? list[0] : null);

/** Everything that follows from choosing a service. A single place or provider needs no choice. */
function serviceChoice(page: PublicPage, service: PublicService, minutes?: number) {
  const locationId = onlyOne(service.locationIds);
  return {
    service,
    minutes: minutes ?? (service.durations.find((d) => d.isDefault) ?? service.durations[0]).minutes,
    locationId,
    provider: service.locationIds.length > 1 ? null : onlyOne(providersFor(page, service, locationId)),
    date: null,
    startAt: null,
  };
}

export const priceOf = (s: WizardState) => s.service?.durations.find((d) => d.minutes === s.minutes)?.price ?? null;
export const endOf = (s: WizardState) => (s.startAt && s.minutes ? new Date(Date.parse(s.startAt) + s.minutes * 60e3).toISOString() : null);

/** What to ask the server for, or null until enough is chosen */
export const searchOf = (s: WizardState): SlotSearch | null =>
  s.service && s.minutes && s.provider && (s.locationId || s.service.locationIds.length === 0)
    ? { serviceId: s.service.id, durationMinutes: s.minutes, providerId: s.provider === 'any' ? undefined : s.provider.id, locationId: s.locationId ?? undefined }
    : null;

/** The held time, if it still belongs to the current choices */
export const heldTime = (s: WizardState) => (s.hold && s.hold.search === JSON.stringify(searchOf(s)) ? s.hold : null);

/** All booking-flow state in one place, with the navigation rules. */
export function useBookingWizard(page: PublicPage, preselected: PublicService | null) {
  const [state, setState] = useState<WizardState>(() => ({
    step: 0,
    dir: 1,
    service: null,
    minutes: null,
    locationId: null,
    provider: null,
    date: null,
    startAt: null,
    hour12: true,
    tz: detectedTimeZone(),
    hold: null,
    details: null,
    booking: null,
    ...(preselected && serviceChoice(page, preselected)),
  }));
  const update = useCallback((patch: Partial<WizardState>) => setState((s) => ({ ...s, ...patch })), []);

  const selectService = useCallback(
    (service: PublicService, minutes?: number) =>
      setState((s) => {
        if (s.service?.id !== service.id) return { ...s, ...serviceChoice(page, service, minutes) };
        return minutes && minutes !== s.minutes ? { ...s, minutes, date: null, startAt: null } : s;
      }),
    [page],
  );

  const goTo = useCallback((step: number) => setState((s) => ({ ...s, step, dir: step > s.step ? 1 : -1 })), []);

  return { state, update, selectService, goTo };
}
