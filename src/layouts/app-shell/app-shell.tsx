import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { AnimatedOutlet } from '@/components/motion/animated-outlet';
import { modulePath } from '@/modules/registry';
import type { ModuleDefinition } from '@/modules/types';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

interface AppShellProps {
  modules: ModuleDefinition[];
  sidebarHeader: ReactNode;
  sidebarFooter: ReactNode;
  topbarActions?: ReactNode;
  /** Shown above every page */
  notice?: ReactNode;
  badges?: Parameters<typeof Sidebar>[0]['badges'];
  /** Sheets, dialogs and palettes that any page in this portal may open */
  overlays?: ReactNode;
}

/** Sidebar + top bar layout shared by the business and staff portals. */
export function AppShell({ modules, sidebarHeader, sidebarFooter, topbarActions, notice, badges, overlays }: AppShellProps) {
  const { pathname } = useLocation();
  const current = modules.find((m) => pathname.startsWith(modulePath(m)));

  useEffect(() => {
    if (current) document.title = `${current.label} — Slotra`;
    window.scrollTo({ top: 0 });
  }, [current]);

  return (
    <div className="min-h-screen">
      <Sidebar modules={modules} header={sidebarHeader} footer={sidebarFooter} badges={badges} />
      <div className="flex min-h-screen flex-col lg:pl-64">
        <Topbar modules={modules} actions={topbarActions} />
        <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 lg:p-6">
          {notice}
          <AnimatedOutlet />
        </main>
      </div>
      {overlays}
    </div>
  );
}
