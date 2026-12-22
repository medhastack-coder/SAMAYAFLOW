import { PageHeader } from '@/components/page-header';
import { BookingCalendar } from '@/features/calendar/components/booking-calendar';

export default function StaffCalendarPage() {
  return (
    <>
      <PageHeader title="My calendar" description="Bookings assigned to you." />
      <BookingCalendar showProviders={false} />
    </>
  );
}
