import { Link } from 'react-router';
import { ShieldAlert } from 'lucide-react';
import { useSession } from '@/features/auth/hooks';

/** Owners have seven days to set up two-factor sign-in. After that the server refuses everything else. */
export function TwoFactorReminder() {
  const { data: session } = useSession();
  const by = session?.user.twoFactorRequiredBy;
  if (!by) return null;
  return (
    <div role="status" className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-warning/40 bg-warning/10 px-4 py-2.5 text-sm">
      <ShieldAlert className="size-4 shrink-0" />
      <span className="min-w-0 flex-1">Set up two-factor sign-in by {new Date(by).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })} to keep using your workspace.</span>
      <Link to="/account/security" className="font-medium underline underline-offset-4">
        Set it up
      </Link>
    </div>
  );
}
