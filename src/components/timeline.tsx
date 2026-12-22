import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { fadeUp, stagger } from '@/design-system/motion';

export interface TimelineItem {
  id: string;
  dotColor?: string;
  content: ReactNode;
}

/** Vertical timeline whose entries cascade in. */
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <motion.ol variants={stagger(0.05)} initial="hidden" animate="show" className="relative ml-1.5 space-y-4 border-l">
      {items.map((item) => (
        <motion.li key={item.id} variants={fadeUp} className="relative pl-5">
          <span className="absolute -left-[5px] top-1.5 size-2.5 rounded-full border-2 border-background bg-foreground" style={item.dotColor ? { background: item.dotColor } : undefined} />
          {item.content}
        </motion.li>
      ))}
    </motion.ol>
  );
}
