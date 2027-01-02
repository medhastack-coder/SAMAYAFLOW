import type { ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Link } from 'react-router';
import { LoaderCircle, MailCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { AuthHeading } from './auth-heading';

interface Props {
  title?: string;
  subtitle: ReactNode;
  /** Anything else worth knowing while waiting */
  note?: ReactNode;
  /** Sends the same email again */
  send?: () => Promise<unknown>;
}

/** Shown after asking for an email. It never says whether the address has an account. */
export function CheckEmail({ title = 'Check your email', subtitle, note, send }: Props) {
  const again = useMutation({
    mutationFn: async () => send?.(),
    onSuccess: () => toast.info('Sent again. Only the newest email is sure to work.'),
    onError: (err) => toast.error(err.message),
  });
  return (
    <div className="text-center">
      <AuthHeading icon={MailCheck} title={title} subtitle={subtitle} />
      <div className="mt-4 space-y-2 rounded-lg border p-3 text-left text-sm text-muted-foreground">
        <p>It can take a few minutes. Check your spam folder too.</p>
        {note && <p>{note}</p>}
      </div>
      <Button className="mt-6 w-full" asChild>
        <Link to="/login">Go to sign in</Link>
      </Button>
      {send && (
        <Button variant="ghost" className="mt-2 w-full" disabled={again.isPending} onClick={() => again.mutate()}>
          {again.isPending && <LoaderCircle className="animate-spin" />}
          Send the email again
        </Button>
      )}
    </div>
  );
}
