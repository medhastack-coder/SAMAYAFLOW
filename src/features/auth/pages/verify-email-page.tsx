import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CircleCheck, LoaderCircle, MailCheck, MailX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { authApi } from '../api';
import { AuthHeading } from '../components/auth-heading';

/** Opened from the link in the email. The token is after "#", so it never reaches a web server's logs. */
function ConfirmLink({ token }: { token: string }) {
  // A query, so that opening the page confirms once even if React mounts it twice
  const confirm = useQuery({ queryKey: ['verify-email', token], queryFn: () => authApi.verifyEmail(token).then(() => true), retry: false, staleTime: Infinity });

  if (confirm.isPending) {
    return (
      <p role="status" className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <LoaderCircle className="size-4 animate-spin" />
        Confirming your email
      </p>
    );
  }
  return (
    <>
      {confirm.isError ? (
        <AuthHeading icon={MailX} title="This link did not work" subtitle={confirm.error.message} />
      ) : (
        <AuthHeading icon={CircleCheck} title="Email confirmed" subtitle="Sign in to set up your workspace." />
      )}
      <Button className="mt-6 w-full" asChild>
        <Link to="/login">Go to sign in</Link>
      </Button>
    </>
  );
}

function CheckInbox({ email }: { email?: string }) {
  const resend = useMutation({
    mutationFn: authApi.resendVerification,
    onSuccess: () => toast.info('If the email still needs confirming, a new link is on its way'),
    onError: (err) => toast.error(err.message),
  });
  return (
    <>
      <AuthHeading icon={MailCheck} title="Check your email" subtitle={`We sent a link to ${email ?? 'your email address'}. Open it to confirm your account, then sign in.`} />
      <Button className="mt-6 w-full" asChild>
        <Link to="/login">Go to sign in</Link>
      </Button>
      {email && (
        <Button variant="ghost" className="mt-2 w-full" disabled={resend.isPending} onClick={() => resend.mutate(email)}>
          Send the email again
        </Button>
      )}
    </>
  );
}

export default function VerifyEmailPage() {
  const { hash, state } = useLocation() as { hash: string; state: { email?: string } | null };
  useEffect(() => {
    document.title = 'Confirm your email — Slotra';
  }, []);
  return <section className="text-center">{hash.length > 1 ? <ConfirmLink token={hash.slice(1)} /> : <CheckInbox email={state?.email} />}</section>;
}
