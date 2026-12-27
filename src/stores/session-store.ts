import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SessionState {
  /**
   * Whether to ask the server who is signed in. The sign-in itself is an
   * HttpOnly cookie that JavaScript cannot read, so nothing secret is stored here.
   */
  signedIn: boolean;
  /** Sent as X-Workspace-Id. The server checks membership on every request. */
  workspaceId: string | null;
  /** Demo token for the customer portal, which gets its own cookie sign-in in Phase 3 */
  customerToken: string | null;
  /** An invitation opened before signing in. It works only for the address it was sent to. */
  inviteToken: string | null;
  setSignedIn: (signedIn: boolean) => void;
  setWorkspaceId: (workspaceId: string | null) => void;
  setCustomerToken: (token: string | null) => void;
  setInviteToken: (token: string | null) => void;
  clear: () => void;
}

const SIGNED_OUT = { signedIn: false, workspaceId: null };

/**
 * Who the user is and what they may do comes from GET /me (see
 * features/auth/hooks), so the server stays the source of truth.
 */
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      ...SIGNED_OUT,
      customerToken: null,
      inviteToken: null,
      setSignedIn: (signedIn) => set(signedIn ? { signedIn } : SIGNED_OUT),
      setWorkspaceId: (workspaceId) => set({ workspaceId }),
      setCustomerToken: (customerToken) => set({ customerToken }),
      setInviteToken: (inviteToken) => set({ inviteToken }),
      clear: () => set({ ...SIGNED_OUT, customerToken: null }),
    }),
    {
      name: 'slotra-session',
      version: 1,
      // Version 0 kept a sign-in token here. Drop it.
      migrate: () => ({ ...SIGNED_OUT, customerToken: null, inviteToken: null }),
    },
  ),
);
