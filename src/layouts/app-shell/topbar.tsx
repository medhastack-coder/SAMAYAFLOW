import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, PanelLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/misc';
import { ThemeToggle } from '@/components/brand';
import { modulePath } from '@/modules/registry';
import type { ModuleDefinition } from '@/modules/types';
import { useUiStore } from '@/stores/ui-store';

/** Sticky header with a breadcrumb that animates when the page changes. */
export function Topbar({ modules, actions }: { modules: ModuleDefinition[]; actions?: ReactNode }) {
  const { pathname } = useLocation();
  const setSidebarOpen = useUiStore((s) => s.setSidebarOpen);
  const current = modules.find((m) => pathname.startsWith(modulePath(m)));

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur">
      <Button variant="ghost" size="icon-sm" className="lg:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
        <PanelLeft />
      </Button>
      <Separator orientation="vertical" className="h-4 self-center lg:hidden" />
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
        <AnimatePresence mode="popLayout" initial={false}>
          {current && (
            <motion.span key={current.portal + current.id} className="flex min-w-0 items-center gap-1.5" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
              <span className="hidden text-muted-foreground sm:inline">{current.group}</span>
              <ChevronRight className="hidden size-3.5 text-muted-foreground sm:inline" />
              <span className="truncate font-medium">{current.label}</span>
            </motion.span>
          )}
        </AnimatePresence>
      </nav>
      <div className="ml-auto flex items-center gap-1.5">
        {actions}
        <ThemeToggle size="icon-sm" />
      </div>
    </header>
  );
}
