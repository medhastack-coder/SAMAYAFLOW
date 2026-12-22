import { useEffect, useRef } from 'react';
import { animate, useInView, useReducedMotion } from 'motion/react';

interface Props {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  duration?: number;
  className?: string;
}

/** Counts up from the previous value to `value` when it scrolls into view. */
export function AnimatedNumber({ value, prefix = '', suffix = '', decimals, duration = 0.9, className }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const from = useRef(0);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const places = decimals ?? (String(value).split('.')[1]?.length || 0);

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    const fmt = (v: number) => prefix + v.toLocaleString(undefined, { minimumFractionDigits: places, maximumFractionDigits: places }) + suffix;
    if (reduce) {
      el.textContent = fmt(value);
      return;
    }
    const controls = animate(from.current, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => (el.textContent = fmt(v)),
    });
    from.current = value;
    return () => controls.stop();
  }, [value, inView, prefix, suffix, places, duration, reduce]);

  return (
    <span ref={ref} className={className}>
      {prefix}0{suffix}
    </span>
  );
}
