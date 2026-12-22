import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { spring } from '@/design-system/motion';

export function AuthHeading({ title, subtitle, icon: Icon }: { title: string; subtitle: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="space-y-2 text-center">
      {Icon && (
        <motion.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={spring.bouncy} className="mx-auto flex size-12 items-center justify-center rounded-full border">
          <Icon className="size-5" />
        </motion.span>
      )}
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-muted-foreground">{subtitle}</p>
    </div>
  );
}
