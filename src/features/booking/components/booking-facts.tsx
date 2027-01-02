import type { ReactNode } from 'react';
import { Calendar, CalendarPlus, Clock, CreditCard, Download, Info, MapPin, Tag, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatMoney } from '@/lib/format';
import type { PublicBooking } from '../api';
import { downloadIcs, fmtDate, fmtTime, googleCalendarUrl, zoneLabel, type CalendarEvent, type ClockPrefs } from '../time';

/** What, when, where and how much, for the last step and for the private link. */
export function BookingFacts({ booking: b, clock }: { booking: PublicBooking; clock: ClockPrefs }) {
  const rows: [typeof Tag, ReactNode][] = [
    [Tag, <b className="font-medium">{b.serviceName}</b>],
    [User, b.autoAssigned ? `${b.providerName} (chosen for you)` : b.providerName],
    [Calendar, fmtDate(b.startAt, clock.tz, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })],
    [
      Clock,
      <>
        {fmtTime(b.startAt, clock)} – {fmtTime(b.endAt, clock)} <span className="text-muted-foreground">({zoneLabel(clock.tz)})</span>
      </>,
    ],
  ];
  if (b.location) rows.push([MapPin, [b.location.name, b.location.address].filter(Boolean).join(', ')]);
  if (b.meetingDetails) rows.push([Info, <span className="whitespace-pre-line">{b.meetingDetails}</span>]);
  rows.push([CreditCard, b.price.amount === 0 ? 'Free' : `${formatMoney(b.price)}, paid to the business directly`]);
  return (
    <div className="divide-y rounded-lg border text-left text-sm">
      {rows.map(([Icon, text], i) => (
        <div key={i} className="flex items-start gap-3 px-4 py-3">
          <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 break-words">{text}</span>
        </div>
      ))}
    </div>
  );
}

export function AddToCalendar({ booking: b }: { booking: PublicBooking }) {
  const event: CalendarEvent = {
    id: b.reference,
    title: `${b.serviceName} at ${b.businessName}`,
    startAt: b.startAt,
    endAt: b.endAt,
    location: [b.location?.name, b.location?.address].filter(Boolean).join(', '),
  };
  return (
    <>
      <Button variant="outline" asChild>
        <a href={googleCalendarUrl(event)} target="_blank" rel="noreferrer">
          <CalendarPlus />
          Google Calendar
        </a>
      </Button>
      <Button variant="outline" onClick={() => downloadIcs(event)}>
        <Download />
        Outlook / Apple
      </Button>
    </>
  );
}
