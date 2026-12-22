import { Suspense, useState, type ReactNode } from 'react';
import { useLocation, useOutlet } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { page } from '@/design-system/motion';
import { PageSkeleton } from '@/components/query-state';

/** Keeps the outgoing page on screen while it animates out. */
function Frozen({ children }: { children: ReactNode }) {
  const [frozen] = useState(children);
  return frozen;
}

/**
 * Drop-in replacement for <Outlet /> that cross-fades between routes.
 * Lazy pages show a skeleton while their chunk loads.
 */
export function AnimatedOutlet({ className }: { className?: string }) {
  const { pathname } = useLocation();
  const outlet = useOutlet();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={pathname} variants={page} initial="hidden" animate="show" exit="exit" className={className}>
        <Suspense fallback={<PageSkeleton />}>
          <Frozen>{outlet}</Frozen>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
}
