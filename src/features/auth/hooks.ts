import { useState } from 'react';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ApiError } from '@/services/api/client';
import type { Role, Session } from '@/types/domain';
import { useSessionStore } from '@/stores/session-store';
import { authApi, type WorkspaceInput } from './api';

/**
 * The secret part of an email link. It is kept after leaving the page, because the page
 * stays on screen while it animates out and the address has already changed by then.
 */
export function useLinkHash() {
  const { hash } = useLocation();
  const [opened, setOpened] = useState(hash);
  if (hash && hash !== opened) setOpened(hash);
  return hash || opened;
}

export const sessionKey = ['session'] as const;

async function fetchSession(workspaceId: string | null) {
  try {
    return await authApi.me(workspaceId);
  } catch (err) {
    // The user was removed from the workspace they last used, so fall back to another
    if (workspaceId && err instanceof ApiError && err.status === 404) return authApi.me(null);
    throw err;
  }
}

/** Loads a workspace's session into the cache first, then makes that workspace current. */
async function openSession(qc: QueryClient, workspaceId: string | null) {
  const session = await fetchSession(workspaceId);
  const id = session.workspace?.id ?? null;
  qc.setQueryData([...sessionKey, id], session);
  useSessionStore.getState().setWorkspaceId(id);
  return session;
}

/** The signed-in user, their role, workspace and server-granted permissions. */
export function useSession() {
  const signedIn = useSessionStore((s) => s.signedIn);
  const workspaceId = useSessionStore((s) => s.workspaceId);
  const qc = useQueryClient();
  return useQuery({
    queryKey: [...sessionKey, workspaceId],
    queryFn: () => openSession(qc, workspaceId),
    enabled: signedIn,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export const homePathFor = (role: Role) =>
  ({ owner: '/app', admin: '/app', staff: '/staff', superadmin: '/admin', customer: '/portal' })[role];

/** A new user has no workspace yet, and must create one first. */
export const needsWorkspace = (session: Session) => !session.workspace && session.role !== 'superadmin';

/** The server refuses an owner's workspace requests until two-factor is on. */
export const twoFactorOverdue = (session: Session) => !!session.user.twoFactorRequiredBy && new Date(session.user.twoFactorRequiredBy) <= new Date();

/** These come before any page the user was on their way to */
export const afterSignIn = (home: string, next: string | null) => {
  // Only paths inside this app. "//other.site" is another website.
  const wanted = next && /^\/(?![/\\])/.test(next) ? next : home;
  return home === '/welcome' || home === '/invite' ? home : wanted;
};

/** Where a signed-in person starts */
export function startPath(session: Session) {
  if (useSessionStore.getState().inviteToken) return '/invite';
  return needsWorkspace(session) ? '/welcome' : homePathFor(session.role);
}

/** Call once the server has set the sign-in cookie. Loads the session and returns the right portal path. */
export function useStartSession() {
  const qc = useQueryClient();
  const setSignedIn = useSessionStore((s) => s.setSignedIn);
  return async () => {
    const session = await openSession(qc, null);
    setSignedIn(true);
    return startPath(session);
  };
}

export function useCreateWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: Pick<WorkspaceInput, 'name' | 'industry' | 'timeZone'>) => {
      // India first (decision D3). Both can be changed in Settings.
      const workspace = await authApi.createWorkspace({ ...values, currency: 'INR', locale: 'en-IN' });
      await openSession(qc, workspace.id);
      qc.resetQueries({ predicate: (q) => q.queryKey[0] !== sessionKey[0] });
    },
  });
}

export function useAcceptInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (token: string) => {
      const workspace = await authApi.acceptInvitation(token);
      const session = await openSession(qc, workspace.id);
      useSessionStore.getState().setInviteToken(null);
      qc.resetQueries({ predicate: (q) => q.queryKey[0] !== sessionKey[0] });
      return { home: homePathFor(session.role), name: workspace.name };
    },
    // The page explains the problem itself
    onError: () => {},
  });
}

export function useLogout() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const setSignedIn = useSessionStore((s) => s.setSignedIn);
  return useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      setSignedIn(false);
      qc.clear();
      navigate(useSessionStore.getState().inviteToken ? '/invite' : '/login');
    },
    // The cookie is still valid, so do not pretend the user is signed out
    onError: (err) => toast.error(`Could not sign out. ${err.message}`),
  });
}

export function useSwitchWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => openSession(qc, id),
    onSuccess: (session) => {
      // Drop the previous workspace's data instead of showing it while the new data loads
      qc.resetQueries({ predicate: (q) => q.queryKey[0] !== sessionKey[0] });
      toast.info(`Switched to ${session.workspace?.name}`);
    },
    onError: (err) => toast.error(err.message),
  });
}
