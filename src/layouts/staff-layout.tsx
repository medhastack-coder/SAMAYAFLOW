import { Link } from 'react-router';
import { CalendarClock, Globe } from 'lucide-react';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { BookingSheet } from '@/features/bookings/components/booking-sheet';
import { CustomerSheet } from '@/features/customers/components/customer-sheet';
import { NotificationsMenu } from '@/features/notifications/notifications-menu';
import { useSession } from '@/features/auth/hooks';
import { useModules } from '@/modules/use-modules';
import { AppShell } from './app-shell/app-shell';
import { UserMenu } from './app-shell/user-menu';

function StaffHeader() {
  const { data: session } = useSession();
  return (
    <div className="flex h-12 items-center gap-2 px-2">
      <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <CalendarClock className="size-4" />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-sm font-semibold text-foreground">{session?.workspace?.name}</span>
        <span className="block text-xs text-muted-foreground">Staff portal</span>
      </span>
    </div>
  );
}

/** Service providers: their own schedule, availability and customers. */
export default function StaffLayout() {
  const modules = useModules('staff');
  const { data: session } = useSession();
  return (
    <AppShell
      modules={modules}
      sidebarHeader={<StaffHeader />}
      sidebarFooter={
        <UserMenu>
          <DropdownMenuItem asChild>
            <Link to={`/book/${session?.workspace?.slug}`}>
              <Globe />
              Public booking page
            </Link>
          </DropdownMenuItem>
        </UserMenu>
      }
      topbarActions={<NotificationsMenu />}
      overlays={
        <>
          <BookingSheet />
          <CustomerSheet />
        </>
      }
    />
  );
}
