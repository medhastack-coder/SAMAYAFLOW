import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import type { Role } from '@/types/domain';
import { useSessionStore } from '@/stores/session-store';
import { authApi } from './api';

export const sessionKey = ['session'] as const;

/** The signed-in user, their role, workspace and server-granted permissions. */
export function useSession() {
  const token = useSessionStore((s) => s.token);
  return useQuery({
    queryKey: [...sessionKey, token],
    queryFn: authApi.me,
    enabled: !!token,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export const homePathFor = (role: Role) =>
  ({ owner: '/app', admin: '/app', staff: '/staff', superadmin: '/admin', customer: '/portal' })[role];

/** Stores a new token, loads the session for it and returns the right portal path. */
export function useStartSession() {
  const qc = useQueryClient();
  const setToken = useSessionStore((s) => s.setToken);
  return async (token: string) => {
    setToken(token);
    const session = await qc.fetchQuery({ queryKey: [...sessionKey, token], queryFn: authApi.me });
    return homePathFor(session.role);
  };
}

export function useLogout() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const clear = useSessionStore((s) => s.setToken);
  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      clear(null);
      qc.clear();
      navigate('/login');
    },
  });
}

export function useSwitchWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.switchWorkspace,
    onSuccess: (ws) => {
      qc.invalidateQueries();
      toast.info(`Switched to ${ws.name}`);
    },
  });
}
