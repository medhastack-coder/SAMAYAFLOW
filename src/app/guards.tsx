import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { LoaderCircle, ShieldX } from 'lucide-react';
import { motion } from 'motion/react';
import { useSession, homePathFor, needsWorkspace, twoFactorOverdue } from '@/features/auth/hooks';
import { useSessionStore } from '@/stores/session-store';
import { ErrorState } from '@/components/query-state';
import type { Portal } from '@/modules/types';
import type { Role } from '@/types/domain';

const PORTAL_ROLES: Record<Portal, Role[]> = {
  business: ['owner', 'admin'],
  staff: ['staff'],
  admin: ['superadmin'],
};

export function FullScreenLoader() {
  return (
    <div className="grid min-h-screen place-items-center">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
        <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
      </motion.div>
    </div>
  );
}

/**
 * Sends signed-out users to the login page and users of another role to
 * their own portal. This is navigation, not security: the API checks
 * permissions on every request.
 */
export function RequirePortal({ portal, children }: { portal: Portal; children: ReactNode }) {
  const signedIn = useSessionStore((s) => s.signedIn);
  const location = useLocation();
  const session = useSession();

  if (!signedIn) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (session.isPending) return <FullScreenLoader />;
  if (session.isError) {
    return (
      <div className="grid min-h-screen place-items-center p-6">
        <ErrorState message={session.error.message} onRetry={() => session.refetch()} />
      </div>
    );
  }
  if (needsWorkspace(session.data)) return <Navigate to="/welcome" replace />;
  if (twoFactorOverdue(session.data)) return <Navigate to="/account/security" replace />;
  if (!PORTAL_ROLES[portal].includes(session.data.role)) return <Navigate to={homePathFor(session.data.role)} replace />;
  return <>{children}</>;
}

/** For pages about the person rather than a workspace. */
export function RequireSignIn({ children }: { children: ReactNode }) {
  const signedIn = useSessionStore((s) => s.signedIn);
  const { pathname } = useLocation();
  return signedIn ? <>{children}</> : <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />;
}

export function NoAccess() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <ShieldX className="size-8 text-muted-foreground" />
      <h1 className="text-lg font-semibold">You don't have access to this page</h1>
      <p className="max-w-sm text-sm text-muted-foreground">Ask the workspace owner to update your role if you need it.</p>
    </div>
  );
}
