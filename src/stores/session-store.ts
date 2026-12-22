import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SessionState {
  /** Bearer token for staff, owners and platform admins */
  token: string | null;
  /** Bearer token from the customer portal's passwordless sign-in */
  customerToken: string | null;
  setToken: (token: string | null) => void;
  setCustomerToken: (token: string | null) => void;
  clear: () => void;
}

/**
 * Only tokens live here. Who the user is and what they may do comes from
 * GET /me (see features/auth/hooks), so the server stays the source of truth.
 */
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      token: null,
      customerToken: null,
      setToken: (token) => set({ token }),
      setCustomerToken: (customerToken) => set({ customerToken }),
      clear: () => set({ token: null, customerToken: null }),
    }),
    { name: 'slotra-session' },
  ),
);
