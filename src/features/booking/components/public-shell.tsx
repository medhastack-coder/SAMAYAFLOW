import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { LogoMark, ThemeToggle } from '@/components/brand';
import { accentVariables } from '@/design-system/accent';

/** Header and footer of the pages customers see. The accent colour replaces the theme's main colour. */
export function PublicShell({ title, accent, children }: { title: string; accent?: string | null; children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-muted/30" style={accentVariables(accent)}>
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="container flex h-14 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2 font-semibold">
            <LogoMark className="shrink-0" />
            <span className="truncate">{title}</span>
          </div>
          <ThemeToggle size="icon-sm" />
        </div>
      </header>
      <main className="container flex-1 py-8">{children}</main>
      <footer className="pb-8 text-center text-xs text-muted-foreground">
        Powered by{' '}
        <Link to="/" className="font-medium text-foreground hover:underline">
          Slotra
        </Link>
      </footer>
    </div>
  );
}
