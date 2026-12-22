import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Link } from 'react-router';
import { Crown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { StatusBadge } from '@/components/status-badge';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { money } from '@/lib/format';
import { useCancelSubscription, usePortalSummary } from '../hooks';

/** Circular progress that draws itself */
function Ring({ value, total }: { value: number; total: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-36">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" className="stroke-muted" />
        <motion.circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          className="stroke-primary"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value / total) }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="text-3xl font-bold">{value}</p>
          <p className="text-xs text-muted-foreground">of {total} left</p>
        </div>
      </div>
    </div>
  );
}

export default function PortalPackagesPage() {
  const query = usePortalSummary();
  const cancel = useCancelSubscription();
  const [confirm, confirmDialog] = useConfirm();

  return (
    <>
      <PageHeader title="Packages & membership" description="Your prepaid sessions and plans." />
      <QueryState query={query}>
        {({ pack, membership }) => (
          <StaggerGroup className="grid gap-6 md:grid-cols-2">
            <StaggerItem>
              <Card className="h-full">
                <CardHeaderRow title={pack.name} description={`Bought ${pack.bought} · Expires ${pack.expires}`} />
                <CardContent className="flex flex-col items-center gap-5">
                  <Ring value={pack.left} total={pack.total} />
                  <Button asChild className="w-full">
                    <Link to="/book/aura-wellness?service=s4">Book with a credit</Link>
                  </Button>
                </CardContent>
              </Card>
            </StaggerItem>
            <StaggerItem>
              <Card className="h-full">
                <CardHeaderRow
                  title={
                    <span className="flex items-center gap-2">
                      <Crown className="size-4 text-warning" />
                      {membership.name}
                    </span>
                  }
                  description={membership.perks}
                  action={<StatusBadge status={membership.active ? 'active' : 'cancelled'} />}
                />
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-3 text-center">
                    {[
                      [money(membership.price), 'per month'],
                      [String(membership.credits), 'credit left'],
                      [membership.renews, membership.active ? 'renews' : 'ends'],
                    ].map(([v, l]) => (
                      <div key={l} className="rounded-lg border p-3">
                        <p className="font-semibold">{v}</p>
                        <p className="text-xs text-muted-foreground">{l}</p>
                      </div>
                    ))}
                  </div>
                  {membership.active ? (
                    <Button
                      variant="outline"
                      className="w-full"
                      disabled={cancel.isPending}
                      onClick={async () => {
                        const ok = await confirm({ title: 'Cancel membership?', description: `You keep your perks until ${membership.renews}. You won't be charged again.`, confirmLabel: 'Cancel membership', destructive: true });
                        if (ok) cancel.mutate(undefined, { onSuccess: (r) => toast.success(`Membership ends on ${r.endsOn}`) });
                      }}
                    >
                      Cancel membership
                    </Button>
                  ) : (
                    <p className="text-center text-sm text-muted-foreground">Your membership won't renew.</p>
                  )}
                </CardContent>
              </Card>
            </StaggerItem>
          </StaggerGroup>
        )}
      </QueryState>
      {confirmDialog}
    </>
  );
}
