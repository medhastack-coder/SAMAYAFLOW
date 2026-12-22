import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { CalendarOff, Copy, Loader2, Plus, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Input, NativeSelect } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { QueryState } from '@/components/query-state';
import { EmptyState } from '@/components/empty-state';
import type { Availability, DateOverride, Weekday } from '@/types/domain';
import { useAvailabilitySchedule, useSaveAvailability } from '../hooks';

const DAYS: Weekday[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ZONES = ['America/Los_Angeles', 'America/New_York', 'Europe/London', 'Europe/Berlin', 'Asia/Kolkata', 'Asia/Singapore', 'Australia/Sydney'];

const rowMotion = { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: 'auto' }, exit: { opacity: 0, height: 0 }, transition: { duration: 0.2 } } as const;

function OverrideForm({ onAdd }: { onAdd: (o: DateOverride) => void }) {
  const [date, setDate] = useState('');
  const [label, setLabel] = useState('');
  const [closed, setClosed] = useState(true);
  const [from, setFrom] = useState('10:00');
  const [to, setTo] = useState('14:00');
  const add = () => {
    if (!date) return toast.error('Pick a date');
    onAdd({
      id: 'o' + Date.now(),
      date: new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      label: label || 'Special hours',
      hours: closed ? 'Closed' : `${from} – ${to}`,
    });
    setDate('');
    setLabel('');
  };
  return (
    <div className="space-y-3 rounded-lg border border-dashed p-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
        <Input placeholder="Label, e.g. Holiday" value={label} onChange={(e) => setLabel(e.target.value)} aria-label="Label" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={closed} onCheckedChange={(v) => setClosed(v === true)} />
          Closed all day
        </label>
        {!closed && (
          <div className="flex items-center gap-2">
            <Input type="time" value={from} onChange={(e) => setFrom(e.target.value)} className="w-28" aria-label="From" />
            <span className="text-muted-foreground">–</span>
            <Input type="time" value={to} onChange={(e) => setTo(e.target.value)} className="w-28" aria-label="To" />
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

function Editor({ memberId, initial }: { memberId: string; initial: Availability }) {
  const [draft, setDraft] = useState(initial);
  const save = useSaveAvailability(memberId);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);

  const setDay = (day: Weekday, ranges: [string, string][]) => setDraft((d) => ({ ...d, week: { ...d.week, [day]: ranges } }));
  const copyToAll = (day: Weekday) => {
    setDraft((d) => ({ ...d, week: Object.fromEntries(DAYS.map((x) => [x, d.week[x].length ? d.week[day].map((r) => [...r]) : []])) as Availability['week'] }));
    toast.info(`Copied ${day}'s hours to every working day`);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <Card>
        <CardHeaderRow
          title="Weekly hours"
          description="Customers can only book inside these hours."
          action={
            <NativeSelect value={draft.timeZone} onChange={(e) => setDraft((d) => ({ ...d, timeZone: e.target.value }))} className="h-8 w-auto text-xs" aria-label="Time zone">
              {ZONES.map((z) => (
                <option key={z} value={z}>
                  {z.replace(/_/g, ' ')}
                </option>
              ))}
            </NativeSelect>
          }
        />
        <CardContent className="divide-y">
          {DAYS.map((day) => {
            const ranges = draft.week[day];
            const on = ranges.length > 0;
            return (
              <div key={day} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-start">
                <label className="flex w-36 shrink-0 items-center gap-3 pt-1.5 text-sm font-medium">
                  <Switch checked={on} onCheckedChange={(v) => setDay(day, v ? [['09:00', '17:00']] : [])} />
                  {day}
                </label>
                <div className="flex-1 space-y-2">
                  <AnimatePresence initial={false}>
                    {!on && (
                      <motion.p key="off" {...rowMotion} className="pt-1.5 text-sm text-muted-foreground">
                        Unavailable
                      </motion.p>
                    )}
                    {ranges.map(([from, to], i) => (
                      <motion.div key={i} {...rowMotion} className="overflow-hidden">
                        <div className="flex items-center gap-2">
                          <Input type="time" value={from} onChange={(e) => setDay(day, ranges.map((r, j) => (j === i ? [e.target.value, r[1]] : r)))} className="w-28" aria-label={`${day} start`} />
                          <span className="text-muted-foreground">–</span>
                          <Input type="time" value={to} onChange={(e) => setDay(day, ranges.map((r, j) => (j === i ? [r[0], e.target.value] : r)))} className="w-28" aria-label={`${day} end`} />
                          {from >= to && <span className="text-xs text-destructive">End must be after start</span>}
                          <Button variant="ghost" size="icon-sm" onClick={() => setDay(day, ranges.filter((_, j) => j !== i))} aria-label="Remove hours">
                            <X />
                          </Button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
                {on && (
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon-sm" onClick={() => setDay(day, [...ranges, [ranges.at(-1)?.[1] ?? '13:00', '18:00']])} aria-label={`Add hours on ${day}`}>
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
          <CardHeaderRow title="Date overrides" description="Holidays and one-off hours." />
          <CardContent className="space-y-3">
            {draft.overrides.length === 0 && <EmptyState icon={CalendarOff}>No overrides yet.</EmptyState>}
            <AnimatePresence initial={false}>
              {draft.overrides.map((o) => (
                <motion.div key={o.id} {...rowMotion} className="overflow-hidden">
                  <div className="flex items-center gap-3 rounded-lg border p-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{o.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {o.date} · {o.hours}
                      </p>
                    </div>
                    <Button variant="ghost-destructive" size="icon-sm" onClick={() => setDraft((d) => ({ ...d, overrides: d.overrides.filter((x) => x.id !== o.id) }))} aria-label={`Remove ${o.label}`}>
                      <Trash2 />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            <OverrideForm onAdd={(o) => setDraft((d) => ({ ...d, overrides: [...d.overrides, o] }))} />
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
                  disabled={save.isPending}
                  onClick={() => {
                    const bad = DAYS.some((d) => draft.week[d].some(([a, b]) => a >= b));
                    if (bad) return toast.error('Fix the highlighted hours first');
                    const { memberId: _ignored, ...body } = draft;
                    save.mutate(body);
                  }}
                >
                  {save.isPending && <Loader2 className="animate-spin" />}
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

/** Weekly hours and date overrides for one schedule. */
export function AvailabilityEditor({ memberId }: { memberId: string }) {
  const query = useAvailabilitySchedule(memberId);
  return <QueryState query={query}>{(data) => <Editor key={`${memberId}-${query.dataUpdatedAt}`} memberId={memberId} initial={data} />}</QueryState>;
}
