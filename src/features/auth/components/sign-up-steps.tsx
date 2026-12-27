import { AnimatePresence, motion } from 'motion/react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { spring } from '@/design-system/motion';

function StepDot({ n, state, label }: { n: number; state: 'current' | 'done' | 'todo'; label: string }) {
  return (
    <span className={cn('flex items-center gap-2', state === 'current' ? 'font-medium' : 'text-muted-foreground')}>
      <motion.span
        layout
        className={cn(
          'grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold transition-colors',
          state === 'current' && 'border-primary text-foreground shadow-[0_0_0_3px] shadow-primary/10',
          state === 'done' && 'border-primary bg-primary text-primary-foreground',
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={state === 'done' ? 'check' : 'n'} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={spring.bouncy}>
            {state === 'done' ? <Check className="size-3.5" /> : n}
          </motion.span>
        </AnimatePresence>
      </motion.span>
      {label}
    </span>
  );
}

/** Progress through sign-up: the account first, then (after confirming the email) the workspace. */
export function SignUpSteps({ current }: { current: 'account' | 'workspace' }) {
  const onWorkspace = current === 'workspace';
  return (
    <div className="mb-6 flex items-center gap-2 text-sm">
      <StepDot n={1} label="Account" state={onWorkspace ? 'done' : 'current'} />
      <span className="relative h-px flex-1 overflow-hidden bg-border">
        <motion.span className="absolute inset-0 origin-left bg-primary" initial={{ scaleX: 0 }} animate={{ scaleX: onWorkspace ? 1 : 0 }} transition={{ duration: 0.5 }} />
      </span>
      <StepDot n={2} label="Workspace" state={onWorkspace ? 'current' : 'todo'} />
    </div>
  );
}
