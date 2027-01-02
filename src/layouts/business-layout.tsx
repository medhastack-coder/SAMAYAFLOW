import { useCallback } from 'react';
import { Link } from 'react-router';
import { Contact, ExternalLink, Globe, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Kbd } from '@/components/ui/misc';
import { BookingSheet } from '@/features/bookings/components/booking-sheet';
import { NewBookingDialog } from '@/features/bookings/components/new-booking-dialog';
import { usePageSettings } from '@/features/booking-pages/hooks';
import { usePendingCount } from '@/features/bookings/hooks';
import { CustomerSheet } from '@/features/customers/components/customer-sheet';
import { NotificationsMenu } from '@/features/notifications/notifications-menu';
import { ServiceDialog } from '@/features/services/components/service-dialog';
import { ConfirmEmailReminder } from '@/features/auth/components/confirm-email-reminder';
import { TwoFactorReminder } from '@/features/account/components/two-factor-reminder';
import { useSession } from '@/features/auth/hooks';
import { useModHotkey } from '@/hooks/use-hotkey';
import { cn } from '@/lib/utils';
import { P } from '@/modules/permissions';
import { useModules } from '@/modules/use-modules';
import { useUiStore } from '@/stores/ui-store';
import { AppShell } from './app-shell/app-shell';
import { CommandPalette } from './app-shell/command-palette';
import { UserMenu } from './app-shell/user-menu';
import { WorkspaceSwitcher } from './app-shell/workspace-switcher';

function BookingPageCard() {
  const { data: page } = usePageSettings();
  if (!page) return null;
  return (
    <div className="mx-1 mb-2 rounded-lg border bg-background p-3">
      <p className="flex items-center gap-2 text-sm font-medium">
        <span className={cn('size-2 rounded-full', page.published ? 'bg-success' : 'bg-muted-foreground/40')} />
        {page.published ? 'Booking page is online' : 'Booking page is offline'}
      </p>
      <p className="truncate text-xs text-muted-foreground">/book/{page.slug}</p>
      <Button variant="outline" size="sm" className="mt-2 w-full" asChild>
        {page.published ? (
          <Link to={`/book/${page.slug}`} target="_blank">
            <ExternalLink />
            Open page
          </Link>
        ) : (
          <Link to="/app/pages">Set up page</Link>
        )}
      </Button>
    </div>
  );
}

export default function BusinessLayout() {
  const modules = useModules('business');
  const { data: session } = useSession();
  const can = (p: string) => !!session?.permissions.includes(p);
  const pending = usePendingCount(can(P.bookingsView));
  const setCommandOpen = useUiStore((s) => s.setCommandOpen);
  const setNewBookingOpen = useUiStore((s) => s.setNewBookingOpen);
  const openPalette = useCallback(() => setCommandOpen(true), [setCommandOpen]);
  useModHotkey('k', openPalette);

  return (
    <AppShell
      modules={modules}
      badges={{ pendingBookings: pending }}
      notice={
        <>
          <ConfirmEmailReminder />
          <TwoFactorReminder />
        </>
      }
      sidebarHeader={<WorkspaceSwitcher />}
      sidebarFooter={
        <>
          {can(P.pagesManage) && <BookingPageCard />}
          <UserMenu>
            <DropdownMenuItem asChild>
              <Link to="/portal">
                <Contact />
                Customer portal view
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to={`/book/${session?.workspace?.slug}`}>
                <Globe />
                Public booking page
              </Link>
            </DropdownMenuItem>
          </UserMenu>
        </>
      }
      topbarActions={
        <>
          <Button variant="outline" size="sm" onClick={openPalette} className="hidden w-56 justify-between font-normal text-muted-foreground md:inline-flex">
            <span className="flex items-center gap-2">
              <Search />
              Search…
            </span>
            <Kbd>Ctrl K</Kbd>
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={openPalette} className="md:hidden" aria-label="Search">
            <Search />
          </Button>
          <NotificationsMenu />
          {can(P.bookingsManage) && (
            <Button size="sm" onClick={() => setNewBookingOpen(true)}>
              <Plus />
              <span className="hidden sm:inline">New booking</span>
            </Button>
          )}
        </>
      }
      overlays={
        <>
          <BookingSheet />
          <CustomerSheet />
          {can(P.bookingsManage) && <NewBookingDialog />}
          {can(P.servicesManage) && <ServiceDialog />}
          <CommandPalette modules={modules} />
        </>
      }
    />
  );
}
