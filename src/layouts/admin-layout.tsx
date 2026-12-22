import { useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { motion } from 'motion/react';
import { LogOut, Shield } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LogoMark, ThemeToggle } from '@/components/brand';
import { StatusBadge } from '@/components/status-badge';
import { AnimatedOutlet } from '@/components/motion/animated-outlet';
import { useLogout } from '@/features/auth/hooks';
import { cn } from '@/lib/utils';
import { spring } from '@/design-system/motion';
import { modulePath } from '@/modules/registry';
import { useModules } from '@/modules/use-modules';

function AdminNav({ id }: { id: string }) {
  const modules = useModules('admin');
  return (
    <div className="inline-flex h-9 items-center gap-0.5 rounded-lg bg-muted p-1 text-muted-foreground">
      {modules.map((m) => (
        <NavLink key={m.id} to={modulePath(m)} className={({ isActive }) => cn('relative inline-flex h-full items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors hover:text-foreground', isActive && 'text-foreground')}>
          {({ isActive }) => (
            <>
              {isActive && <motion.span layoutId={`admin-nav-${id}`} transition={spring.snappy} className="absolute inset-0 rounded-md bg-background shadow-[0_1px_3px_0_rgb(0_0_0/0.1)]" />}
              <m.icon className="relative size-4" />
              <span className="relative">{m.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </div>
  );
}

/** Platform console for super administrators. */
export default function AdminLayout() {
  const logout = useLogout();
  const { pathname } = useLocation();
  const modules = useModules('admin');
  const current = modules.find((m) => pathname.startsWith(modulePath(m)));

  useEffect(() => {
    document.title = `${current?.label ?? 'Super admin'} — Slotra`;
  }, [current]);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b bg-background">
        <div className="mx-auto flex h-14 max-w-[1500px] items-center gap-4 px-4 sm:px-6">
          <Link to="/admin" className="flex items-center gap-2 font-semibold">
            <LogoMark icon={Shield} />
            Slotra
            <Badge variant="secondary">Super admin</Badge>
          </Link>
          <nav className="ml-4 hidden md:block">
            <AdminNav id="desktop" />
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <StatusBadge status="operational" label="All systems operational" className="hidden sm:inline-flex" />
            <ThemeToggle size="icon-sm" />
            <Button variant="outline" size="sm" onClick={() => logout.mutate()}>
              <LogOut />
              Log out
            </Button>
          </div>
        </div>
        <div className="overflow-x-auto border-t px-4 py-2 md:hidden">
          <AdminNav id="mobile" />
        </div>
      </header>
      <main className="mx-auto max-w-[1500px] p-4 sm:p-6">
        <AnimatedOutlet />
      </main>
    </div>
  );
}
