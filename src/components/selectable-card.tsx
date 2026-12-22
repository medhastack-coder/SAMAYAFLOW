import type { ComponentProps } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { spring } from '@/design-system/motion';

interface SelectableCardProps extends Omit<ComponentProps<typeof motion.button>, 'ref'> {
  selected: boolean;
}

/**
 * Radio-style option card (service picker, payment option, industry...).
 * Lifts slightly on hover and gives a springy press.
 */
export function SelectableCard({ selected, className, ...props }: SelectableCardProps) {
  return (
    <motion.button
      type="button"
      role="radio"
      aria-checked={selected}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      transition={spring.snappy}
      className={cn(
        'rounded-lg border bg-card text-left outline-none transition-[border-color,background-color,box-shadow] hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring/50',
        selected && 'border-primary ring-1 ring-primary hover:bg-card',
        className,
      )}
      {...props}
    />
  );
}
