import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { CircleCheck, LoaderCircle, MailX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { authApi } from '../api';
import { useLinkHash } from '../hooks';
import { AuthHeading } from '../components/auth-heading';
import { CheckEmail } from '../components/check-email';
import { EmailForm } from '../components/email-form';

/** Opened from the link in the email. The token is after "#", so it never reaches a web server's logs. */
function ConfirmLink({ token, onResent }: { token: string; onResent: (email: string) => void }) {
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
  if (confirm.isError) {
    return (
      <>
        <AuthHeading icon={MailX} title="This link did not work" subtitle={confirm.error.message} />
        <EmailForm label="Send a new link" send={authApi.resendVerification} onSent={onResent} />
        <Button variant="ghost" className="mt-2 w-full" asChild>
          <Link to="/login">Go to sign in</Link>
        </Button>
      </>
    );
  }
  return (
    <>
      <AuthHeading icon={CircleCheck} title="Email confirmed" subtitle="Sign in to set up your workspace." />
      <Button className="mt-6 w-full" asChild>
        <Link to="/login">Go to sign in</Link>
      </Button>
    </>
  );
}

export default function VerifyEmailPage() {
  const { state } = useLocation() as { state: { email?: string } | null };
  const hash = useLinkHash();
  const [resentTo, setResentTo] = useState<string | null>(null);
  const email = resentTo ?? state?.email;
  useEffect(() => {
    document.title = 'Confirm your email — Slotra';
  }, []);
  return (
    <section className="text-center">
      {hash.length > 1 && !resentTo ? (
        <ConfirmLink key={hash} token={hash.slice(1)} onResent={setResentTo} />
      ) : (
        <CheckEmail
          subtitle={
            <>
              We sent an email to <span className="break-all font-medium text-foreground">{email ?? 'your address'}</span>. Open the link in it, then sign in.
            </>
          }
          note={resentTo ? 'If the address is already confirmed, no email is sent. Just sign in.' : 'If you already have an account with this address, the email says so. Your old password stays the same.'}
          send={email ? () => authApi.resendVerification(email) : undefined}
        />
      )}
    </section>
  );
}
