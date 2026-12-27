import { useEffect } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, LogOut, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/brand';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { homePathFor, needsWorkspace, twoFactorOverdue, useLogout, useSession } from '@/features/auth/hooks';
import { ChangePasswordCard } from '../components/change-password-card';
import { TwoFactorCard } from '../components/two-factor-card';

/** The signed-in person's own account. It stands outside the portals so that an owner who is past the two-factor deadline can still reach it. */
export default function SecurityPage() {
  const query = useSession();
  const logout = useLogout();
  useEffect(() => {
    document.title = 'Account security — Slotra';
  }, []);

  return (
    <div className="mx-auto min-h-screen w-full max-w-2xl p-4 sm:p-6">
      <QueryState query={query}>
        {(session) => {
          const overdue = twoFactorOverdue(session);
          return (
            <>
              <div className="mb-8 flex items-center justify-between">
                {overdue ? (
                  <span />
                ) : (
                  <Button variant="ghost" size="sm" className="-ml-3" asChild>
                    <Link to={needsWorkspace(session) ? '/welcome' : homePathFor(session.role)}>
                      <ArrowLeft />
                      Back
                    </Link>
                  </Button>
                )}
                <div className="flex items-center gap-1">
                  <ThemeToggle size="icon-sm" />
                  <Button variant="ghost" size="sm" onClick={() => logout.mutate()}>
                    <LogOut />
                    Log out
                  </Button>
                </div>
              </div>
              <PageHeader title="Account security" description={session.user.email} />
              {overdue && (
                <p role="alert" className="mb-6 flex items-start gap-3 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                  Owners need two-factor sign-in after their first week. Set it up to get back to your workspace.
                </p>
              )}
              <div className="space-y-6">
                <TwoFactorCard session={session} />
                <ChangePasswordCard />
              </div>
            </>
          );
        }}
      </QueryState>
    </div>
  );
}
