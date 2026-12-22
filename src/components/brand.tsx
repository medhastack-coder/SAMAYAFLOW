import { Link } from 'react-router';
import { CalendarClock, Moon, Sun, type LucideIcon } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { isDarkTheme, useThemeStore } from '@/stores/theme-store';

export function LogoMark({ icon: Icon = CalendarClock, className }: { icon?: LucideIcon; className?: string }) {
  return (
    <span className={cn('flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground', className)}>
      <Icon className="size-4" />
    </span>
  );
}

export function Logo({ to = '/', className }: { to?: string; className?: string }) {
  return (
    <Link to={to} className={cn('flex items-center gap-2 font-semibold', className)}>
      <LogoMark />
      Slotra
    </Link>
  );
}

/** Sun/moon toggle. The icons rotate past each other when the theme flips. */
export function ThemeToggle({ size = 'icon' }: { size?: 'icon' | 'icon-sm' }) {
  const theme = useThemeStore((s) => s.theme);
  const toggle = useThemeStore((s) => s.toggle);
  const dark = isDarkTheme(theme);
  return (
    <Button variant="ghost" size={size} onClick={toggle} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} className="overflow-hidden">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={dark ? 'moon' : 'sun'}
          initial={{ y: -14, rotate: -90, opacity: 0 }}
          animate={{ y: 0, rotate: 0, opacity: 1 }}
          exit={{ y: 14, rotate: 90, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="flex"
        >
          {dark ? <Moon className="size-4" /> : <Sun className="size-4" />}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}
