import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Lock, Timer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SelectableCard } from '@/components/selectable-card';
import { money, pad2 } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useValidateCoupon } from '../hooks';
import { totalOf, type WizardState } from '../wizard';

function HoldTimer({ expiresAt, onExpire }: { expiresAt: string; onExpire: () => void }) {
  const left = () => Math.max(0, Math.round((new Date(expiresAt).getTime() - Date.now()) / 1000));
  const [secs, setSecs] = useState(left);
  useEffect(() => {
    const t = setInterval(() => {
      const s = left();
      setSecs(s);
      if (s === 0) {
        clearInterval(t);
        onExpire();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [expiresAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const urgent = secs < 60;
  return (
    <Badge variant="outline" className={cn('gap-1.5', urgent && 'border-destructive text-destructive')}>
      <motion.span animate={urgent ? { rotate: [0, -12, 12, 0] } : {}} transition={{ repeat: Infinity, duration: 0.6, repeatDelay: 0.4 }} className="flex">
        <Timer className="!size-3.5" />
      </motion.span>
      Slot held for <b className="font-mono tabular-nums">{`${pad2(Math.floor(secs / 60))}:${pad2(secs % 60)}`}</b>
    </Badge>
  );
}

interface Props {
  slug: string;
  state: WizardState;
  onChange: (patch: Partial<WizardState>) => void;
  onExpire: () => void;
}

export function PaymentStep({ slug, state, onChange, onExpire }: Props) {
  const [code, setCode] = useState(state.coupon ?? '');
  const coupon = useValidateCoupon(slug);
  const total = totalOf(state);

  const apply = () =>
    coupon.mutate(code, {
      onSuccess: (r) => {
        onChange({ discount: r.discount, coupon: r.code });
        toast.success(`${Math.round(r.discount * 100)}% discount applied`);
      },
      onError: (err) => toast.error(err.message),
    });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Payment</h2>
          <p className="text-sm text-muted-foreground">Choose how much to pay now.</p>
        </div>
        {state.hold && <HoldTimer expiresAt={state.hold.expiresAt} onExpire={onExpire} />}
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Amount to pay">
        {(
          [
            ['full', 'Pay in full', 'Pay the whole amount now', total],
            ['deposit', '30% deposit', 'Pay the rest at the studio', Math.round(total * 0.3)],
          ] as const
        ).map(([id, title, sub, amount]) => (
          <SelectableCard key={id} selected={state.pay === id} onClick={() => onChange({ pay: id })} className="p-4">
            <p className="font-medium">{title}</p>
            <p className="text-sm text-muted-foreground">{sub}</p>
            <motion.p key={amount} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-lg font-semibold">
              {money(amount)}
            </motion.p>
          </SelectableCard>
        ))}
      </div>
      <Label className="mb-2 mt-6">Payment method</Label>
      <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Payment method">
        {(['Stripe', 'Razorpay', 'PayPal'] as const).map((g) => (
          <SelectableCard key={g} selected={state.gateway === g} onClick={() => onChange({ gateway: g })} className="py-2.5 text-center text-sm font-medium">
            {g}
          </SelectableCard>
        ))}
      </div>
      {/* In production the gateway's hosted fields (e.g. Stripe Elements) render here, so card data never touches our servers */}
      <div className="mt-4 space-y-3 rounded-lg border bg-muted/30 p-4">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="size-3.5" />
          Secure checkout hosted by <b className="text-foreground">{state.gateway}</b>
        </p>
        <Input className="bg-background" placeholder="Card number" autoComplete="off" aria-label="Card number" />
        <div className="grid grid-cols-2 gap-3">
          <Input className="bg-background" placeholder="MM / YY" autoComplete="off" aria-label="Expiry" />
          <Input className="bg-background" placeholder="CVC" autoComplete="off" aria-label="CVC" />
        </div>
        <p className="text-xs text-muted-foreground">Card details go straight to the payment provider. Slotra never stores them.</p>
      </div>
      <div className="mt-4 flex gap-2">
        <Input placeholder="Coupon or package code" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Coupon code" />
        <Button variant="outline" className="shrink-0" disabled={!code.trim() || coupon.isPending} onClick={apply}>
          Apply
        </Button>
      </div>
    </div>
  );
}
