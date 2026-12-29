import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { teamApi, type AssignmentMode, type Person } from './api';

const TEAM = ['team', 'list'] as const;

/** Everyone on the team page, including members who take no bookings */
export function useTeam(enabled = true) {
  return useQuery({ queryKey: TEAM, queryFn: teamApi.list, staleTime: 5 * 60_000, enabled });
}

/** Only the people customers can be booked with */
export function useProviders(enabled = true) {
  return useQuery({ queryKey: TEAM, queryFn: teamApi.list, staleTime: 5 * 60_000, enabled, select: onlyProviders });
}
const onlyProviders = (team: Person[]) => team.filter((p) => p.isProvider);

/** Services list the people who offer them, and /me says whether you are a provider. */
function useRefresh() {
  const qc = useQueryClient();
  return () => Promise.all([['team'], ['services'], ['session']].map((queryKey) => qc.invalidateQueries({ queryKey })));
}

export function useSetAccepting() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, acceptingBookings }: { id: string; acceptingBookings: boolean }) => teamApi.update(id, { acceptingBookings }),
    onSuccess: (t) => {
      toast.info(t.acceptingBookings ? `${t.name} is accepting new bookings again` : `${t.name} won't receive new bookings. Existing bookings are kept.`);
      return refresh();
    },
  });
}

export function useSavePerson() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, ...body }: Parameters<typeof teamApi.create>[0] & { id?: string }) => (id ? teamApi.update(id, body) : teamApi.create(body)),
    onSuccess: (p, vars) => {
      toast.success(vars.id ? `${p.name} updated` : `${p.name} can now be booked`);
      return refresh();
    },
    // The form shows the message beside its field
    onError: () => {},
  });
}

export function useArchivePerson() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: string) => teamApi.update(id, { archived: true }),
    onSuccess: (p) => {
      toast.success(`${p.name} no longer takes bookings`);
      return refresh();
    },
    onError: (err) => toast.error((err as { fields?: Record<string, string> }).fields?.archived ?? err.message),
  });
}

export function useSetMembership() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Parameters<typeof teamApi.setMembership>[1]) => teamApi.setMembership(id, body),
    onSuccess: (p) => {
      toast.success(p.membershipStatus === 'suspended' ? `${p.name} can no longer sign in to this workspace` : `${p.name} is now ${p.role === 'admin' ? 'an admin' : 'an employee'}`);
      return refresh();
    },
  });
}

export function useInvite() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: teamApi.invite,
    onSuccess: (_r, vars) => {
      toast.success(`Invitation sent to ${vars.email}`);
      return refresh();
    },
    // The form shows the message beside its field
    onError: () => {},
  });
}

export function useAssignmentMode() {
  return useQuery({ queryKey: ['team', 'assignment-mode'], queryFn: teamApi.assignmentMode });
}

export function useSetAssignmentMode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (mode: AssignmentMode) => teamApi.setAssignmentMode(mode),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['team', 'assignment-mode'] }),
  });
}
