import { useEffect } from 'react';
import { Link } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { authApi } from '../api';
import { AuthHeading } from '../components/auth-heading';

export default function VerifyEmailPage() {
  const resend = useMutation({ mutationFn: authApi.resendVerification, onSuccess: () => toast.info('Verification email sent again') });
  useEffect(() => {
    document.title = 'Check your email — Slotra';
  }, []);
  return (
    <section className="text-center">
      <AuthHeading icon={MailCheck} title="Check your email" subtitle="We sent you a verification link. Click it to activate your workspace." />
      <Button className="mt-6 w-full" asChild>
        <Link to="/app">Continue to dashboard</Link>
      </Button>
      <Button variant="ghost" className="mt-2 w-full" disabled={resend.isPending} onClick={() => resend.mutate()}>
        Resend email
      </Button>
    </section>
  );
}
