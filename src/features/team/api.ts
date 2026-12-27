import { get, patch, post, put } from '@/services/api/client';
import type { TeamMember } from '@/types/domain';

export type AssignmentMode = 'round-robin' | 'collective' | 'customer' | 'manual';

export const teamApi = {
  list: () => get<TeamMember[]>('/team'),
  setAccepting: (id: string, accepting: boolean) => patch<TeamMember>(`/team/${id}`, { accepting }),
  invite: (body: { email: string; role: 'admin' | 'staff' }) => post<unknown>('/team/invitations', body),
  assignmentMode: () => get<{ mode: AssignmentMode }>('/team/assignment-mode'),
  setAssignmentMode: (mode: AssignmentMode) => put<{ mode: AssignmentMode }>('/team/assignment-mode', { mode }),
};
