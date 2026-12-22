import { motion, type HTMLMotionProps } from 'motion/react';
import { fadeUp, stagger } from '@/design-system/motion';

/** Fades and lifts its children into place the first time they scroll into view. */
export function Reveal({ delay = 0, ...props }: HTMLMotionProps<'div'> & { delay?: number }) {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-60px' }}
      transition={{ delay }}
      {...props}
    />
  );
}

/**
 * Staggers its <StaggerItem> children. With `inView` it waits until it is
 * on screen; otherwise it animates as soon as it mounts.
 */
export function StaggerGroup({ each = 0.06, delay = 0, inView = false, ...props }: HTMLMotionProps<'div'> & { each?: number; delay?: number; inView?: boolean }) {
  return (
    <motion.div
      variants={stagger(each, delay)}
      initial="hidden"
      {...(inView ? { whileInView: 'show', viewport: { once: true, margin: '-60px' } } : { animate: 'show' })}
      {...props}
    />
  );
}

export function StaggerItem(props: HTMLMotionProps<'div'>) {
  return <motion.div variants={fadeUp} {...props} />;
}
