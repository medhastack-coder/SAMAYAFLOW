import { useEffect } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { LoaderCircle, MailOpen, MailX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSessionStore } from '@/stores/session-store';
import { useAcceptInvitation, useLogout, useSession } from '../hooks';
import { AuthHeading } from '../components/auth-heading';

/**
 * Opened from the link in an invitation: /invite#token. Someone without an account
 * registers or signs in first, so the token is kept until they come back.
 */
export default function InvitePage() {
  const navigate = useNavigate();
  const fromLink = useLocation().hash.slice(1);
  const { signedIn, inviteToken, setInviteToken } = useSessionStore();
  const { data: session } = useSession();
  const accept = useAcceptInvitation();
  const logout = useLogout();

  useEffect(() => {
    document.title = 'Your invitation — Slotra';
    if (fromLink) setInviteToken(fromLink);
  }, [fromLink, setInviteToken]);

  const token = fromLink || inviteToken;
  if (!token) return <Navigate to="/login" replace />;

  if (!signedIn) {
    return (
      <section className="text-center">
        <AuthHeading icon={MailOpen} title="You have been invited" subtitle="Use the email address the invitation was sent to." />
        <Button className="mt-6 w-full" asChild>
          <Link to="/login">I have an account</Link>
        </Button>
        <Button variant="outline" className="mt-2 w-full" asChild>
          <Link to="/register">Create an account</Link>
        </Button>
      </section>
    );
  }

  const join = () =>
    accept.mutate(token, {
      onSuccess: ({ home, name }) => {
        toast.success(`You have joined ${name}`);
        navigate(home, { replace: true });
      },
    });

  return (
    <section className="text-center">
      {accept.isError ? (
        <AuthHeading icon={MailX} title="We could not add you" subtitle={accept.error.message} />
      ) : (
        <AuthHeading icon={MailOpen} title="Join your team" subtitle={`You are signed in as ${session?.user.email ?? '…'}.`} />
      )}
      {!accept.isError && (
        <Button className="mt-6 w-full" disabled={accept.isPending || !session} onClick={join}>
          {accept.isPending && <LoaderCircle className="animate-spin" />}
          Accept invitation
        </Button>
      )}
      <Button variant="ghost" className="mt-2 w-full" disabled={logout.isPending} onClick={() => logout.mutate()}>
        Use a different account
      </Button>
      {accept.isError && (
        <Button
          variant="ghost"
          className="mt-2 w-full"
          onClick={() => {
            setInviteToken(null);
            navigate('/app', { replace: true });
          }}
        >
          Continue without joining
        </Button>
      )}
    </section>
  );
}
