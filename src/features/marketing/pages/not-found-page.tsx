import { Link } from 'react-router';
import { motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/brand';
import { spring } from '@/design-system/motion';

export default function NotFoundPage() {
  return (
    <div className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <Logo className="justify-center" />
        <motion.p initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={spring.bouncy} className="mt-10 text-7xl font-bold tracking-tighter">
          404
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <p className="mt-3 text-muted-foreground">That page doesn't exist or has moved.</p>
          <Button className="mt-6" asChild>
            <Link to="/">Back to home</Link>
          </Button>
        </motion.div>
      </div>
    </div>
  );
}
