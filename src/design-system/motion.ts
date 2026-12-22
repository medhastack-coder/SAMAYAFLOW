import type { Transition, Variants } from 'motion/react';

/**
 * Motion tokens. Use these instead of ad-hoc durations so the whole app
 * moves with one rhythm. MotionConfig in app/providers honours the user's
 * "reduce motion" setting for every animation built from these.
 */
export const ease = {
  out: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.35, 1],
  drawer: [0.32, 0.72, 0, 1],
} as const;

export const duration = { fast: 0.15, base: 0.25, slow: 0.5 } as const;

export const spring = {
  /** Tabs, toggles, selection indicators */
  snappy: { type: 'spring', stiffness: 500, damping: 38 },
  /** Dialogs, cards, layout shifts */
  gentle: { type: 'spring', stiffness: 260, damping: 28 },
  /** Small bouncy confirmations */
  bouncy: { type: 'spring', stiffness: 420, damping: 18 },
} satisfies Record<string, Transition>;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: duration.slow, ease: ease.out } },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: duration.base, ease: ease.out } },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  show: { opacity: 1, scale: 1, transition: spring.gentle },
};

export const stagger = (each = 0.06, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: each, delayChildren: delay } },
});

/** Page-level enter/exit used by every portal layout */
export const page: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: duration.base, ease: ease.out } },
  exit: { opacity: 0, y: -4, transition: { duration: duration.fast, ease: ease.inOut } },
};

/** Direction-aware slide for wizards and pagers. Pass `custom={direction}` (1 or -1). */
export const slide: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 32 }),
  center: { opacity: 1, x: 0, transition: { duration: 0.3, ease: ease.out } },
  exit: (dir: number) => ({ opacity: 0, x: dir * -32, transition: { duration: duration.fast, ease: ease.inOut } }),
};
