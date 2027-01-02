/** Time helpers that respect the visitor's chosen time zone and clock format. */
export interface ClockPrefs {
  tz: string;
  hour12: boolean;
}

export const fmtTime = (iso: string, p: ClockPrefs) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: p.hour12, timeZone: p.tz });

export const fmtDate = (iso: string, tz: string, opts: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' }) => new Date(iso).toLocaleDateString([], { ...opts, timeZone: tz });

export const hourIn = (iso: string, tz: string) => Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: tz }).format(new Date(iso)));

/** The calendar date of an instant in a zone, as YYYY-MM-DD */
export const dateKeyIn = (at: string | number, tz: string) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: tz }).format(new Date(at));

export const zoneLabel = (tz: string) => tz.replace(/_/g, ' ');

const icsDate = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsText = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n');

export interface CalendarEvent {
  title: string;
  startAt: string;
  endAt: string;
  location: string;
  /** Stays the same for one booking, so importing it again replaces the old entry */
  id: string;
}

/** Downloads an .ics file that Outlook and Apple Calendar can import. */
export function downloadIcs(e: CalendarEvent) {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Slotra//Booking//EN',
    'BEGIN:VEVENT',
    `UID:${e.id}@slotra.app`,
    `DTSTAMP:${icsDate(new Date().toISOString())}`,
    `DTSTART:${icsDate(e.startAt)}`,
    `DTEND:${icsDate(e.endAt)}`,
    `SUMMARY:${icsText(e.title)}`,
    `LOCATION:${icsText(e.location)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'appointment.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const googleCalendarUrl = (e: CalendarEvent) =>
  `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${icsDate(e.startAt)}/${icsDate(e.endAt)}&location=${encodeURIComponent(e.location)}`;
