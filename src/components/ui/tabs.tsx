import * as React from 'react';
import { motion } from 'motion/react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { spring } from '@/design-system/motion';

export interface TabItem<T extends string> {
  value: T;
  label?: React.ReactNode;
  icon?: LucideIcon;
  count?: number;
  /** Accessible name when the label is hidden (icon-only tabs) */
  ariaLabel?: string;
}

interface TabsProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  items: TabItem<T>[];
  size?: 'default' | 'sm';
  className?: string;
  /** Hide labels below the sm breakpoint and show only icons */
  collapseLabels?: boolean;
  'aria-label'?: string;
}

/**
 * Segmented tab list in the shadcn style. The active pill is a shared
 * motion element (layoutId), so it glides between tabs instead of jumping.
 */
export function Tabs<T extends string>({ value, onValueChange, items, size = 'default', className, collapseLabels, ...aria }: TabsProps<T>) {
  const layoutId = React.useId();
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + items.length) % items.length;
    refs.current[next]?.focus();
    onValueChange(items[next].value);
  };

  return (
    <div
      role="tablist"
      aria-label={aria['aria-label']}
      className={cn(
        'inline-flex items-center gap-0.5 rounded-lg bg-muted p-1 text-muted-foreground',
        size === 'sm' ? 'h-8' : 'h-9',
        className,
      )}
    >
      {items.map((item, i) => {
        const active = item.value === value;
        const Icon = item.icon;
        return (
          <button
            key={item.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="tab"
            type="button"
            aria-selected={active}
            aria-label={item.ariaLabel}
            tabIndex={active ? 0 : -1}
            onClick={() => onValueChange(item.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              'relative inline-flex h-full flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 font-medium outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50',
              size === 'sm' ? 'px-2.5 text-xs' : 'text-sm',
              active && 'text-foreground',
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={spring.snappy}
                className="absolute inset-0 rounded-md bg-background shadow-[0_1px_3px_0_rgb(0_0_0/0.1)]"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {Icon && <Icon className="size-4" />}
              {item.label && <span className={cn(collapseLabels && 'hidden sm:inline')}>{item.label}</span>}
              {item.count !== undefined && <span className="text-xs tabular-nums text-muted-foreground">{item.count}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
