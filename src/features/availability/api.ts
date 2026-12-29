import { get, put } from '@/services/api/client';
import type { Weekday } from '@/types/domain';

export const DAYS: Weekday[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Local times as HH:MM. An end of 00:00 means midnight at the end of the day. */
export interface Hours {
  start: string;
  end: string;
  locationId: string | null;
}

export interface DateOverride {
  /** Only used as a list key */
  id: string;
  /** YYYY-MM-DD */
  date: string;
  type: 'unavailable' | 'custom_hours';
  start: string | null;
  end: string | null;
  label: string | null;
}

export interface Schedule {
  timeZone: string;
  usesWorkspaceSchedule: boolean;
  week: Record<Weekday, Hours[]>;
  overrides: DateOverride[];
}

export interface BookingOutsideHours {
  id: string;
  reference: string;
  startAt: string;
  timeZone: string;
  service: { name: string };
  provider: { name: string };
  customer: { name: string } | null;
}

/** The "Availability" shape in the API contract */
export interface AvailabilityDto {
  timeZone: string;
  usesWorkspaceSchedule: boolean;
  rules: { weekday: number; start: string; end: string; locationId?: string | null }[];
  overrides: (Omit<DateOverride, 'id'> & { id?: string })[];
}

// Browsers' time inputs cannot show 24:00
const shown = (end: string) => (end === '24:00' ? '00:00' : end);
const sent = (end: string) => (end === '00:00' ? '24:00' : end);
export const endsAfterStart = (start: string, end: string) => start !== '' && end !== '' && start < sent(end);

const fromDto = (d: AvailabilityDto): Schedule => ({
  timeZone: d.timeZone,
  usesWorkspaceSchedule: d.usesWorkspaceSchedule,
  week: Object.fromEntries(
    DAYS.map((day, i) => [day, d.rules.filter((r) => r.weekday === i + 1).map((r) => ({ start: r.start, end: shown(r.end), locationId: r.locationId ?? null }))]),
  ) as Schedule['week'],
  overrides: d.overrides.map((o, i) => ({ ...o, id: o.id ?? `${o.date}-${i}`, end: o.end && shown(o.end) })),
});

const toDto = (s: Schedule): AvailabilityDto => ({
  timeZone: s.timeZone,
  usesWorkspaceSchedule: s.usesWorkspaceSchedule,
  rules: DAYS.flatMap((day, i) => s.week[day].map((h) => ({ ...h, weekday: i + 1, end: sent(h.end) }))),
  overrides: s.overrides.map(({ id: _key, ...o }) => ({ ...o, end: o.end && sent(o.end) })),
});

/** `scope` is a provider id, or 'workspace' for business hours. Staff can only read and write their own. */
export const availabilityApi = {
  get: (scope: string) => get<{ data: AvailabilityDto }>(`/availability/${scope}`).then((r) => fromDto(r.data)),
  save: (scope: string, body: Schedule) =>
    put<{ data: { availability: AvailabilityDto; bookingsOutsideHours: BookingOutsideHours[] } }>(`/availability/${scope}`, toDto(body)).then(({ data }) => ({
      schedule: fromDto(data.availability),
      bookingsOutsideHours: data.bookingsOutsideHours,
    })),
};
