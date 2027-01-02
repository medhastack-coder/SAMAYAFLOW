import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { authApi } from '../api';
import { AuthHeading } from '../components/auth-heading';
import { CheckEmail } from '../components/check-email';
import { EmailForm } from '../components/email-form';

export default function ForgotPasswordPage() {
  const { state } = useLocation() as { state: { email?: string } | null };
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Reset password — Slotra';
  }, []);

  if (sentTo) {
    return (
      <section>
        <CheckEmail
          subtitle={
            <>
              If <span className="break-all font-medium text-foreground">{sentTo}</span> has an account, a reset link is on its way.
            </>
          }
          note="The link works once, for 60 minutes. If you ask again, use the newest email."
          send={() => authApi.forgotPassword(sentTo)}
        />
        <Button variant="ghost" className="mt-2 w-full" onClick={() => setSentTo(null)}>
          Use another email
        </Button>
      </section>
    );
  }
  return (
    <section>
      <AuthHeading title="Reset your password" subtitle="We'll email you a secure link to reset it" />
      <EmailForm label="Send reset link" initial={state?.email} send={authApi.forgotPassword} onSent={setSentTo} />
      <Button variant="ghost" className="mt-4 w-full" asChild>
        <Link to="/login">
          <ArrowLeft />
          Back to sign in
        </Link>
      </Button>
    </section>
  );
}
