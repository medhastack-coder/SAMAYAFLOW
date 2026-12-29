import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { CalendarOff, Copy, Loader2, Plus, Trash2, TriangleAlert, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Input, NativeSelect } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { QueryState } from '@/components/query-state';
import { EmptyState } from '@/components/empty-state';
import { formatDate, formatTime, timeZones, toDateKey } from '@/lib/format';
import type { Weekday } from '@/types/domain';
import { DAYS, endsAfterStart, type BookingOutsideHours, type DateOverride, type Hours, type Schedule } from '../api';
import { useAvailabilitySchedule, useSaveAvailability } from '../hooks';

const rowMotion = { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: 'auto' }, exit: { opacity: 0, height: 0 }, transition: { duration: 0.2 } } as const;

const overrideHours = (o: DateOverride) => (o.type === 'unavailable' ? 'Closed' : `${o.start} – ${o.end}`);
const overrideDate = (o: DateOverride) => formatDate(`${o.date}T00:00:00`, { month: 'short', day: 'numeric', year: 'numeric' });

function OverrideForm({ onAdd, taken }: { onAdd: (o: DateOverride) => void; taken: (date: string, closed: boolean) => boolean }) {
  const [date, setDate] = useState('');
  const [label, setLabel] = useState('');
  const [closed, setClosed] = useState(true);
  const [from, setFrom] = useState('10:00');
  const [to, setTo] = useState('14:00');
  const add = () => {
    if (!date) return toast.error('Pick a date');
    if (!closed && !endsAfterStart(from, to)) return toast.error('The end must be after the start');
    if (taken(date, closed)) return toast.error('That date is already in the list');
    onAdd({ id: crypto.randomUUID(), date, label: label.trim() || null, type: closed ? 'unavailable' : 'custom_hours', start: closed ? null : from, end: closed ? null : to });
    setDate('');
    setLabel('');
  };
  return (
    <div className="space-y-3 rounded-lg border border-dashed p-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <Input type="date" min={toDateKey(new Date())} value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
        <Input maxLength={120} placeholder="Label, e.g. Holiday" value={label} onChange={(e) => setLabel(e.target.value)} aria-label="Label" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={closed} onCheckedChange={(v) => setClosed(v === true)} />
          Closed all day
        </label>
        {!closed && (
          <div className="flex items-center gap-2">
            <Input type="time" value={from} onChange={(e) => setFrom(e.target.value)} className="w-28 min-w-0" aria-label="From" />
            <span className="text-muted-foreground">–</span>
            <Input type="time" value={to} onChange={(e) => setTo(e.target.value)} className="w-28 min-w-0" aria-label="To" />
          </div>
        )}
        <Button size="sm" variant="outline" className="ml-auto" onClick={add}>
          <Plus />
          Add date
        </Button>
      </div>
    </div>
  );
}

/** One more stretch after the last one: an hour's break, then up to four hours */
function nextHours(last: Hours): Hours {
  const from = Math.min(Number((last.end === '00:00' ? '24:00' : last.end).slice(0, 2)) + 1, 22);
  return { start: `${String(from).padStart(2, '0')}:00`, end: `${String(Math.min(from + 4, 23)).padStart(2, '0')}:00`, locationId: last.locationId };
}

interface EditorProps {
  scope: string;
  initial: Schedule;
  saving: boolean;
  onSave: (schedule: Schedule) => void;
}

function Editor({ scope, initial, saving, onSave }: EditorProps) {
  const [draft, setDraft] = useState(initial);
  const [zones] = useState(() => timeZones(initial.timeZone));
  const follows = scope !== 'workspace' && draft.usesWorkspaceSchedule;
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);

  const setDay = (day: Weekday, ranges: Hours[]) => setDraft((d) => ({ ...d, week: { ...d.week, [day]: ranges } }));
  const setHours = (day: Weekday, i: number, change: Partial<Hours>) => setDay(day, draft.week[day].map((h, j) => (j === i ? { ...h, ...change } : h)));
  const copyToAll = (day: Weekday) => {
    setDraft((d) => ({ ...d, week: Object.fromEntries(DAYS.map((x) => [x, d.week[x].length ? d.week[day].map((h) => ({ ...h })) : []])) as Schedule['week'] }));
    toast.info(`Copied ${day}'s hours to every working day`);
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <Card>
        <CardHeaderRow
          className="flex-wrap"
          title="Weekly hours"
          description="Customers can only book inside these hours."
          action={
            !follows && (
              <NativeSelect value={draft.timeZone} onChange={(e) => setDraft((d) => ({ ...d, timeZone: e.target.value }))} className="h-8 w-auto max-w-full text-xs" aria-label="Time zone">
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z.replace(/_/g, ' ')}
                </option>
              ))}
            </NativeSelect>
            )
          }
        />
        <CardContent className="divide-y">
          {scope !== 'workspace' && (
            <label className="flex items-center justify-between gap-4 pb-4 text-sm">
              <span>
                <span className="block font-medium">Use business hours</span>
                <span className="text-xs text-muted-foreground">Turn this off to set different hours.</span>
              </span>
              <Switch checked={draft.usesWorkspaceSchedule} onCheckedChange={(usesWorkspaceSchedule) => setDraft((d) => ({ ...d, usesWorkspaceSchedule }))} />
            </label>
          )}
          {follows && !initial.usesWorkspaceSchedule && <p className="py-4 text-sm text-muted-foreground">Business hours will apply once you save.</p>}
          {follows &&
            initial.usesWorkspaceSchedule &&
            DAYS.map((day) => (
              <div key={day} className="flex justify-between gap-4 py-3 text-sm">
                <span className="font-medium">{day}</span>
                <span className="text-right tabular-nums text-muted-foreground">{initial.week[day].map((h) => `${h.start} – ${h.end}`).join(', ') || 'Unavailable'}</span>
              </div>
            ))}
          {!follows && DAYS.map((day) => {
            const ranges = draft.week[day];
            const on = ranges.length > 0;
            return (
              <div key={day} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-start">
                <label className="flex w-32 shrink-0 items-center gap-3 pt-1.5 text-sm font-medium">
                  <Switch checked={on} onCheckedChange={(v) => setDay(day, v ? [{ start: '09:00', end: '17:00', locationId: null }] : [])} />
                  {day}
                </label>
                <div className="min-w-0 flex-1 space-y-2">
                  <AnimatePresence initial={false}>
                    {!on && (
                      <motion.p key="off" {...rowMotion} className="pt-1.5 text-sm text-muted-foreground">
                        Unavailable
                      </motion.p>
                    )}
                    {ranges.map(({ start, end }, i) => (
                      <motion.div key={i} {...rowMotion} className="overflow-hidden">
                        <div className="flex items-center gap-1.5 p-0.5">
                          <Input type="time" value={start} onChange={(e) => setHours(day, i, { start: e.target.value })} className="w-28 min-w-0" aria-label={`${day} start`} />
                          <span className="text-muted-foreground">–</span>
                          <Input type="time" value={end} onChange={(e) => setHours(day, i, { end: e.target.value })} className="w-28 min-w-0" aria-label={`${day} end`} />
                          <Button variant="ghost" size="icon-sm" onClick={() => setDay(day, ranges.filter((_, j) => j !== i))} aria-label="Remove hours">
                            <X />
                          </Button>
                        </div>
                        {!endsAfterStart(start, end) && <p className="px-0.5 pb-0.5 text-xs text-destructive">End must be after start</p>}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
                {on && (
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon-sm" onClick={() => setDay(day, [...ranges, nextHours(ranges.at(-1)!)])} aria-label={`Add hours on ${day}`}>
                      <Plus />
                    </Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => copyToAll(day)} aria-label={`Copy ${day} to all days`}>
                      <Copy />
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>
      <div className="space-y-6">
        <Card>
          <CardHeaderRow title="Days off and special hours" description={scope === 'workspace' ? 'These dates apply to everyone, so use them for holidays.' : 'Leave or different hours for this person only.'} />
          <CardContent className="space-y-3">
            {draft.overrides.length === 0 && <EmptyState icon={CalendarOff}>No dates yet.</EmptyState>}
            <AnimatePresence initial={false}>
              {draft.overrides.map((o) => (
                <motion.div key={o.id} {...rowMotion} className="overflow-hidden">
                  <div className="flex items-center gap-3 rounded-lg border p-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{o.label ?? (o.type === 'unavailable' ? 'Day off' : 'Special hours')}</p>
                      <p className="text-xs text-muted-foreground">
                        {overrideDate(o)} · {overrideHours(o)}
                      </p>
                    </div>
                    <Button variant="ghost-destructive" size="icon-sm" onClick={() => setDraft((d) => ({ ...d, overrides: d.overrides.filter((x) => x.id !== o.id) }))} aria-label={`Remove ${o.label ?? overrideDate(o)}`}>
                      <Trash2 />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            <OverrideForm onAdd={(o) => setDraft((d) => ({ ...d, overrides: [...d.overrides, o].sort((a, b) => a.date.localeCompare(b.date)) }))} taken={(date, closed) => draft.overrides.some((o) => o.date === date && (closed || o.type === 'unavailable'))} />
          </CardContent>
        </Card>
        <AnimatePresence>
          {dirty && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} className="sticky bottom-4 flex items-center justify-between gap-3 rounded-xl border bg-card p-3 shadow-lg">
              <span className="text-sm text-muted-foreground">Unsaved changes</span>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setDraft(initial)}>
                  Discard
                </Button>
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() => {
                    const bad = !follows && DAYS.some((d) => draft.week[d].some((h) => !endsAfterStart(h.start, h.end)));
                    if (bad) return toast.error('Fix the highlighted hours first');
                    onSave(draft);
                  }}
                >
                  {saving && <Loader2 className="animate-spin" />}
                  Save
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function OutsideHours({ bookings }: { bookings: BookingOutsideHours[] }) {
  return (
    <motion.div {...rowMotion} className="mb-6 overflow-hidden rounded-xl border border-warning/50 bg-warning/5 p-4" role="status">
      <p className="flex items-center gap-2 text-sm font-medium">
        <TriangleAlert className="size-4 text-warning" />
        {bookings.length === 1 ? '1 booking is now outside these hours' : `${bookings.length}${bookings.length === 50 ? ' or more' : ''} bookings are now outside these hours`}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">They are still booked. Move or cancel them if they no longer work.</p>
      <ul className="mt-3 max-h-60 space-y-1.5 overflow-y-auto text-sm">
        {bookings.map((b) => (
          <li key={b.id}>
            {formatDate(b.startAt, { weekday: 'short', month: 'short', day: 'numeric', timeZone: b.timeZone })}, {formatTime(b.startAt, { timeZone: b.timeZone })} · {b.service.name} · {b.customer?.name ?? 'Customer'} with {b.provider.name}
          </li>
        ))}
      </ul>
    </motion.div>
  );
}

function ScheduleEditor({ scope }: { scope: string }) {
  const query = useAvailabilitySchedule(scope);
  const save = useSaveAvailability(scope);
  const outside = save.data?.bookingsOutsideHours ?? [];
  return (
    <QueryState query={query}>
      {(data) => (
        <>
          <AnimatePresence>{outside.length > 0 && <OutsideHours bookings={outside} />}</AnimatePresence>
          <Editor key={query.dataUpdatedAt} scope={scope} initial={data} saving={save.isPending} onSave={(s) => save.mutate(s)} />
        </>
      )}
    </QueryState>
  );
}

/** Weekly hours and dates for one provider, or for the business when `scope` is 'workspace'. */
export function AvailabilityEditor({ scope }: { scope: string }) {
  return <ScheduleEditor key={scope} scope={scope} />;
}
