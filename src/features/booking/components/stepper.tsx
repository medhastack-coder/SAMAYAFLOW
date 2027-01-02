import { forwardRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { spring } from '@/design-system/motion';
import { STEPS } from '../wizard';

export const Stepper = forwardRef<HTMLDivElement, { step: number }>(function Stepper({ step }, ref) {
  return (
    <div ref={ref} className="flex scroll-mt-20 items-center gap-2" aria-label={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}>
      {STEPS.map((label, i) => {
        const done = i < step;
        const current = i === step;
        return (
          <div key={label} className={cn('flex items-center gap-2', i < STEPS.length - 1 && 'flex-1')}>
            <motion.span
              animate={{ scale: current ? 1.08 : 1 }}
              transition={spring.snappy}
              className={cn(
                'grid size-7 shrink-0 place-items-center rounded-full border bg-background text-xs font-semibold text-muted-foreground transition-colors',
                current && 'border-primary text-foreground shadow-[0_0_0_3px] shadow-primary/10',
                done && 'border-primary bg-primary text-primary-foreground',
              )}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={done ? 'c' : 'n'} initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={spring.bouncy}>
                  {done ? <Check className="size-3.5" /> : i + 1}
                </motion.span>
              </AnimatePresence>
            </motion.span>
            <span className={cn('hidden text-sm md:inline', current ? 'font-medium' : 'text-muted-foreground')}>{label}</span>
            {i < STEPS.length - 1 && (
              <span className="relative h-px flex-1 overflow-hidden bg-border">
                <motion.span className="absolute inset-0 origin-left bg-primary" initial={false} animate={{ scaleX: done ? 1 : 0 }} transition={{ duration: 0.4 }} />
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
});
