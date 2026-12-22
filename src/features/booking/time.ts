/** Time helpers that respect the visitor's chosen time zone and clock format. */
export interface ClockPrefs {
  tz: string;
  hour12: boolean;
}

export const fmtTime = (iso: string | Date, p: ClockPrefs) =>
  new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: p.hour12, timeZone: p.tz });

export const fmtDate = (iso: string | Date, tz: string, opts: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' }) =>
  new Date(iso).toLocaleDateString([], { ...opts, timeZone: tz });

export const hourIn = (iso: string, tz: string) => Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: tz }).format(new Date(iso)));

const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** Downloads an .ics file that Outlook and Apple Calendar can import. */
export function downloadIcs(title: string, start: Date, end: Date, location: string) {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Slotra//Booking//EN',
    'BEGIN:VEVENT',
    `UID:${crypto.randomUUID()}@slotra.app`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${title}`,
    `LOCATION:${location}`,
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

export const googleCalendarUrl = (title: string, start: Date, end: Date, location: string) =>
  `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${icsDate(start)}/${icsDate(end)}&location=${encodeURIComponent(location)}`;
