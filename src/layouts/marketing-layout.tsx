import { useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo, ThemeToggle } from '@/components/brand';
import { AnimatedOutlet } from '@/components/motion/animated-outlet';
import { cn } from '@/lib/utils';

const NAV = [
  ['#features', 'Features'],
  ['#how', 'How it works'],
  ['#industries', 'Industries'],
  ['#pricing', 'Pricing'],
  ['#faq', 'FAQ'],
];

const FOOTER = [
  { title: 'Product', links: [['/#features', 'Features'], ['/#pricing', 'Pricing'], ['/book', 'Booking page demo'], ['/app', 'Dashboard']] },
  { title: 'Portals', links: [['/portal', 'Customer portal'], ['/staff', 'Staff portal'], ['/admin', 'Super admin'], ['/login', 'Log in']] },
  { title: 'Company', links: [['/', 'About'], ['/', 'Contact'], ['/#faq', 'Help center'], ['/', 'Privacy']] },
];

function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 8));

  return (
    <header className={cn('sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur transition-shadow', scrolled ? 'shadow-sm' : 'border-transparent')}>
      <div className="container flex h-14 items-center gap-6">
        <Logo />
        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          {NAV.map(([href, label]) => (
            <a key={href} href={href} className="group relative transition-colors hover:text-foreground">
              {label}
              <span className="absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-foreground transition-transform duration-300 group-hover:scale-x-100" />
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <Button variant="ghost" asChild className="hidden sm:inline-flex">
            <Link to="/login">Log in</Link>
          </Button>
          <Button size="sm" asChild className="hidden sm:inline-flex">
            <Link to="/register">Get started</Link>
          </Button>
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t md:hidden">
            <div className="container grid gap-1 py-3 text-sm">
              {NAV.map(([href, label]) => (
                <a key={href} href={href} onClick={() => setOpen(false)} className="rounded-md px-2 py-2 hover:bg-accent">
                  {label}
                </a>
              ))}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Button variant="outline" asChild>
                  <Link to="/login">Log in</Link>
                </Button>
                <Button asChild>
                  <Link to="/register">Get started</Link>
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-t">
      <div className="container grid gap-10 py-12 text-sm sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo />
          <p className="mt-4 max-w-xs text-muted-foreground">Appointment booking and scheduling for freelancers, clinics, salons, studios and growing teams.</p>
        </div>
        {FOOTER.map((col) => (
          <div key={col.title}>
            <p className="mb-3 font-medium">{col.title}</p>
            <ul className="space-y-2 text-muted-foreground">
              {col.links.map(([to, label]) => (
                <li key={label}>
                  <Link to={to} className="hover:text-foreground">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t">
        <p className="container py-6 text-xs text-muted-foreground">© 2026 Slotra. All rights reserved.</p>
      </div>
    </footer>
  );
}

export default function MarketingLayout() {
  return (
    <div className="min-h-screen">
      <Header />
      <main>
        <AnimatedOutlet />
      </main>
      <Footer />
    </div>
  );
}
