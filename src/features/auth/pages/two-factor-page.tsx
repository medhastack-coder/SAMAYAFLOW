import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { motion, useAnimationControls } from 'motion/react';
import { toast } from 'sonner';
import { ArrowLeft, LoaderCircle, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { authApi } from '../api';
import { useStartSession } from '../hooks';
import { AuthHeading } from '../components/auth-heading';

const LENGTH = 6;

export default function TwoFactorPage() {
  const { state } = useLocation() as { state: { challengeId?: string } | null };
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const startSession = useStartSession();
  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(''));
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const shake = useAnimationControls();

  const verify = useMutation({
    mutationFn: authApi.verifyTwoFactor,
    onSuccess: async ({ token }) => {
      const home = await startSession(token);
      toast.success('Signed in successfully');
      navigate(params.get('next') ?? home, { replace: true });
    },
    onError: (err) => {
      toast.error(err.message);
      shake.start({ x: [0, -10, 10, -6, 6, 0], transition: { duration: 0.4 } });
      setDigits(Array(LENGTH).fill(''));
      refs.current[0]?.focus();
    },
  });

  useEffect(() => {
    document.title = 'Verify — Slotra';
    refs.current[0]?.focus();
  }, []);

  if (!state?.challengeId) return <Navigate to="/login" replace />;

  const setAt = (i: number, v: string) => setDigits((d) => d.map((x, j) => (j === i ? v : x)));

  const onPaste = (e: ClipboardEvent) => {
    const nums = (e.clipboardData.getData('text').match(/\d/g) ?? []).slice(0, LENGTH);
    if (!nums.length) return;
    e.preventDefault();
    setDigits(Array.from({ length: LENGTH }, (_, i) => nums[i] ?? ''));
    refs.current[Math.min(nums.length, LENGTH - 1)]?.focus();
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (digits.some((d) => !d)) {
      shake.start({ x: [0, -8, 8, -4, 4, 0], transition: { duration: 0.35 } });
      return toast.error('Enter all 6 digits');
    }
    verify.mutate({ challengeId: state.challengeId!, code: digits.join('') });
  };

  return (
    <section>
      <AuthHeading icon={ShieldCheck} title="Two-factor verification" subtitle="Enter the 6-digit code from your authenticator app" />
      <form onSubmit={submit} className="mt-6 grid gap-4">
        <motion.div animate={shake} className="flex justify-center gap-2" onPaste={onPaste}>
          {digits.map((d, i) => (
            <motion.input
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              value={d}
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              maxLength={1}
              aria-label={`Digit ${i + 1}`}
              animate={{ scale: d ? [1, 1.12, 1] : 1 }}
              transition={{ duration: 0.2 }}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, '').slice(-1);
                setAt(i, v);
                if (v) refs.current[i + 1]?.focus();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Backspace' && !d) refs.current[i - 1]?.focus();
              }}
              className={cn(
                'h-12 w-11 rounded-md border border-input bg-transparent text-center text-lg font-semibold shadow-xs outline-none transition-colors focus-visible:ring-1 focus-visible:ring-ring',
                i === 3 && 'ml-3',
                d && 'border-foreground/40',
              )}
            />
          ))}
        </motion.div>
        <Button type="submit" className="w-full" disabled={verify.isPending}>
          {verify.isPending && <LoaderCircle className="animate-spin" />}
          Verify
        </Button>
        <Button variant="ghost" className="w-full" asChild>
          <Link to="/login">
            <ArrowLeft />
            Back to sign in
          </Link>
        </Button>
      </form>
    </section>
  );
}
