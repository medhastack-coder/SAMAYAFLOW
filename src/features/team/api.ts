import { get, patch, post, put } from '@/services/api/client';

export type AssignmentMode = 'round-robin' | 'collective' | 'customer' | 'manual';
export type MemberRole = 'admin' | 'staff';

/** One row of the team page: a provider, a member who takes no bookings, or an open invitation. */
export interface Person {
  id: string;
  name: string;
  title: string | null;
  /** Null for people who may not manage the team */
  email: string | null;
  phone: string | null;
  acceptingBookings: boolean;
  maxBookingsPerDay: number | null;
  serviceIds: string[];
  locationIds: string[];
  role: 'owner' | MemberRole | null;
  /** Null when this person has no login */
  membershipStatus: 'invited' | 'active' | 'suspended' | null;
  isProvider: boolean;
}

export type PersonInput = Pick<Person, 'name' | 'title' | 'email' | 'phone' | 'maxBookingsPerDay' | 'serviceIds' | 'locationIds'>;

type Data<T> = { data: T };
const unwrap = <T>(r: Data<T>) => r.data;

export const teamApi = {
  list: () => get<Data<Person[]>>('/team').then(unwrap),
  /** `memberId` lets someone who already has a login take bookings */
  create: (body: Partial<PersonInput> & { name: string; memberId?: string }) => post<Data<Person>>('/team', body).then(unwrap),
  update: (id: string, body: Partial<PersonInput> & { acceptingBookings?: boolean; archived?: boolean }) => patch<Data<Person>>(`/team/${id}`, body).then(unwrap),
  setMembership: (id: string, body: { role: MemberRole; status: 'active' | 'suspended' }) => put<Data<Person>>(`/team/${id}/membership`, body).then(unwrap),
  invite: (body: { email: string; role: MemberRole; providerId?: string }) => post<unknown>('/team/invitations', body),
  assignmentMode: () => get<{ mode: AssignmentMode }>('/team/assignment-mode'),
  setAssignmentMode: (mode: AssignmentMode) => put<{ mode: AssignmentMode }>('/team/assignment-mode', { mode }),
};
