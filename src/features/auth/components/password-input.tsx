import { useState, type ComponentProps } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { passwordScore } from '../schemas';

export function PasswordInput({ className, ...props }: ComponentProps<typeof Input>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input type={show ? 'text' : 'password'} className={cn('pr-10', className)} {...props} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={String(show)} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ duration: 0.12 }} className="flex">
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </motion.span>
        </AnimatePresence>
      </button>
    </div>
  );
}

const LEVELS = [
  ['Weak', 'bg-destructive'],
  ['Fair', 'bg-warning'],
  ['Good', 'bg-info'],
  ['Strong', 'bg-success'],
];

/** Four-segment strength meter; segments fill with a spring as the score rises. */
export function PasswordMeter({ value }: { value: string }) {
  const score = passwordScore(value);
  const [label, color] = LEVELS[Math.max(score - 1, 0)];
  return (
    <>
      <div className="grid grid-cols-4 gap-1.5" aria-hidden>
        {LEVELS.map((_, i) => (
          <span key={i} className="h-1 overflow-hidden rounded-full bg-muted">
            <motion.span className={cn('block h-full origin-left', color)} initial={false} animate={{ scaleX: i < score ? 1 : 0 }} transition={{ type: 'spring', stiffness: 300, damping: 26 }} />
          </span>
        ))}
      </div>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {value ? `Strength: ${label}` : 'Use 12 or more characters. A few unrelated words work well.'}
      </p>
    </>
  );
}
