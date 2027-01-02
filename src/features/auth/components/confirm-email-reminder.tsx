import { useMutation } from '@tanstack/react-query';
import { MailWarning } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { authApi } from '../api';
import { useSession } from '../hooks';

/** An unconfirmed address may be mistyped, and then a password reset could never arrive. */
export function ConfirmEmailReminder() {
  const { data: session } = useSession();
  const resend = useMutation({
    mutationFn: authApi.resendVerification,
    onSuccess: () => toast.info('A new link is on its way. Check your spam folder too.'),
    onError: (err) => toast.error(err.message),
  });
  if (!session || session.user.emailVerified) return null;
  return (
    <div role="status" className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-warning/40 bg-warning/10 px-4 py-2.5 text-sm">
      <MailWarning className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 basis-48">
        Confirm your email address with the link we sent to <span className="break-all font-medium">{session.user.email}</span>.
      </span>
      <Button variant="link" size="sm" className="h-auto p-0 underline" disabled={resend.isPending} onClick={() => resend.mutate(session.user.email)}>
        Send a new link
      </Button>
    </div>
  );
}
