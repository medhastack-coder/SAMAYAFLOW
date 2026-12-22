import { useCallback, useState } from 'react';
import { detectedTimeZone } from '@/lib/format';
import type { Service } from '@/types/domain';
import type { PublicProvider } from './api';

export const STEPS = ['Service', 'Provider', 'Date & time', 'Details', 'Payment', 'Done'] as const;
export const STEP = { service: 0, provider: 1, datetime: 2, details: 3, payment: 4, done: 5 } as const;

export interface Details {
  name: string;
  email: string;
  phone: string;
  firstVisit: string;
  focus: string[];
  notes: string;
  guests: string[];
  whatsapp: boolean;
  fileName?: string;
}

export interface WizardState {
  step: number;
  /** 1 when moving forward, -1 when moving back; drives the slide direction */
  dir: 1 | -1;
  service: Service | null;
  duration: number | null;
  provider: PublicProvider | null;
  /** YYYY-MM-DD */
  date: string | null;
  /** ISO start time */
  slot: string | null;
  hour12: boolean;
  tz: string;
  pay: 'full' | 'deposit';
  gateway: 'Stripe' | 'Razorpay' | 'PayPal';
  discount: number;
  coupon: string | null;
  hold: { holdId: string; expiresAt: string } | null;
  details: Details | null;
  confirmation: { reference: string; providerName: string; autoAssigned: boolean } | null;
}

const initial = (service: Service | null): WizardState => ({
  step: 0,
  dir: 1,
  service,
  duration: service?.durations[0] ?? null,
  provider: null,
  date: null,
  slot: null,
  hour12: true,
  tz: detectedTimeZone(),
  pay: 'full',
  gateway: 'Stripe',
  discount: 0,
  coupon: null,
  hold: null,
  details: null,
  confirmation: null,
});

export const priceOf = (s: WizardState) => (s.service ? (s.service.priceByDuration?.[s.duration ?? s.service.duration] ?? s.service.price) : 0);
export const isFree = (s: WizardState) => priceOf(s) === 0;
export const totalOf = (s: WizardState) => priceOf(s) * (1 - s.discount);
export const dueNow = (s: WizardState) => (s.pay === 'deposit' && !isFree(s) ? Math.round(totalOf(s) * 0.3) : totalOf(s));
export const endOf = (s: WizardState) => (s.slot && s.duration ? new Date(new Date(s.slot).getTime() + s.duration * 60e3) : null);

/** All booking-flow state in one place, with the navigation rules. */
export function useBookingWizard(preselected: Service | null) {
  const [state, setState] = useState(() => initial(preselected));
  const update = useCallback((patch: Partial<WizardState>) => setState((s) => ({ ...s, ...patch })), []);

  const selectService = useCallback(
    (service: Service, duration?: number) =>
      setState((s) => {
        const changed = s.service?.id !== service.id;
        const d = duration ?? (changed || !s.duration || !service.durations.includes(s.duration) ? service.durations[0] : s.duration);
        return { ...s, service, duration: d, ...(changed || d !== s.duration ? { provider: changed ? null : s.provider, date: null, slot: null } : {}) };
      }),
    [],
  );

  /** Move by `delta` steps. Free services skip the payment step. */
  const go = useCallback(
    (delta: 1 | -1) =>
      setState((s) => {
        let next = s.step + delta;
        if (next === STEP.payment && isFree(s)) next += delta;
        return { ...s, step: next, dir: delta };
      }),
    [],
  );

  const goTo = useCallback((step: number) => setState((s) => ({ ...s, step, dir: step > s.step ? 1 : -1 })), []);

  return { state, update, selectService, go, goTo };
}
