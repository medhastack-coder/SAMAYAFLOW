import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { spring } from '@/design-system/motion';
import { groupModules } from '@/modules/use-modules';
import { modulePath } from '@/modules/registry';
import type { ModuleDefinition } from '@/modules/types';
import { useUiStore } from '@/stores/ui-store';

export const sidebarItemClass =
  'relative flex h-8 w-full items-center gap-2 rounded-md px-2 text-sm text-sidebar-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 [&_svg]:size-4 [&_svg]:shrink-0';

interface SidebarProps {
  modules: ModuleDefinition[];
  header: ReactNode;
  footer: ReactNode;
  badges?: Partial<Record<NonNullable<ModuleDefinition['badge']>, number>>;
}

function Nav({ modules, badges }: Pick<SidebarProps, 'modules' | 'badges'>) {
  const close = useUiStore((s) => s.setSidebarOpen);
  return (
    <nav className="flex-1 space-y-4 overflow-y-auto px-2 py-2">
      {groupModules(modules).map(([group, items]) => (
        <div key={group}>
          <p className="flex h-8 items-center px-2 text-xs font-medium text-sidebar-foreground/70">{group}</p>
          <div className="space-y-0.5">
            {items.map((m) => {
              const count = m.badge ? badges?.[m.badge] : undefined;
              return (
                <NavLink key={m.id} to={modulePath(m)} onClick={() => close(false)} className={({ isActive }) => cn(sidebarItemClass, isActive && 'font-medium text-foreground')}>
                  {({ isActive }) => (
                    <>
                      {/* The highlight glides between items as you navigate */}
                      {isActive && <motion.span layoutId="sidebar-active" transition={spring.snappy} className="absolute inset-0 rounded-md bg-sidebar-accent" />}
                      <m.icon className="relative" />
                      <span className="relative">{m.label}</span>
                      {!!count && (
                        <motion.span key={count} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative ml-auto text-xs font-medium tabular-nums text-muted-foreground">
                          {count}
                        </motion.span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function Sidebar({ modules, header, footer, badges }: SidebarProps) {
  const open = useUiStore((s) => s.sidebarOpen);
  const setOpen = useUiStore((s) => s.setSidebarOpen);

  // Each copy gets its own LayoutGroup so the two active highlights never animate into each other
  const body = (id: string) => (
    <LayoutGroup id={id}>
      <div className="relative p-2">{header}</div>
      <Nav modules={modules} badges={badges} />
      <div className="border-t border-sidebar-border p-2">{footer}</div>
    </LayoutGroup>
  );

  return (
    <>
      {/* Desktop: always visible */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-sidebar text-sidebar-foreground lg:flex">{body('desktop')}</aside>

      {/* Mobile: slides in over an overlay */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r bg-sidebar text-sidebar-foreground lg:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={{ left: 0.4, right: 0 }}
              onDragEnd={(_e, info) => info.offset.x < -80 && setOpen(false)}
            >
              {body('mobile')}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
