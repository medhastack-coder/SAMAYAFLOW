import { motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/misc';
import { fadeIn } from '@/design-system/motion';
import { detectedTimeZone, formatTime, pad2 } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { FreeTimesParams } from '../api';
import { useFreeTimes } from '../hooks';

export interface ChosenTime {
  /** Local date as YYYY-MM-DD */
  date: string;
  /** ISO, or null until a time is chosen */
  startAt: string | null;
  /** Ignore working hours, notice and daily limits. The server still refuses overlaps. */
  anyTime: boolean;
}

interface Props {
  /** Null until a service and provider are chosen */
  search: Omit<FreeTimesParams, 'from' | 'to' | 'timeZone'> | null;
  value: ChosenTime;
  onChange: (value: ChosenTime) => void;
  error?: string;
}

const toInstant = (date: string, time: string) => (date && time ? new Date(`${date}T${time}`).toISOString() : null);
const localTime = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

function FreeTimes({ params, value, onChange }: { params: FreeTimesParams; value: ChosenTime; onChange: Props['onChange'] }) {
  const query = useFreeTimes(params);
  if (query.isPending) return <Skeleton className="h-20" />;
  if (query.isError)
    return (
      <p className="text-sm text-muted-foreground">
        {query.error.message}{' '}
        <Button variant="link" size="sm" className="h-auto p-0" onClick={() => query.refetch()}>
          Try again
        </Button>
      </p>
    );
  if (!query.data.length) return <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No free times on this day. Try another date or provider.</p>;
  return (
    <motion.div variants={fadeIn} initial="hidden" animate="show" role="radiogroup" aria-label="Free times" className="grid max-h-40 grid-cols-3 gap-1.5 overflow-y-auto p-0.5 sm:grid-cols-5">
      {query.data.map((t) => {
        const on = value.startAt !== null && Date.parse(value.startAt) === Date.parse(t.startAt);
        return (
          <button
            key={t.startAt}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange({ ...value, startAt: t.startAt })}
            className={cn('rounded-md border px-2 py-1.5 text-sm tabular-nums transition-colors hover:bg-accent', on && 'border-primary bg-primary text-primary-foreground hover:bg-primary')}
          >
            {formatTime(t.startAt)}
          </button>
        );
      })}
    </motion.div>
  );
}

/** Date and time for making or moving a booking. Times are shown in this device's zone, like the calendar. */
export function TimePicker({ search, value, onChange, error }: Props) {
  return (
    <div className="grid gap-4">
      <Field label="Date" htmlFor="tp-date">
        <Input
          id="tp-date"
          type="date"
          value={value.date}
          onChange={(e) => onChange({ ...value, date: e.target.value, startAt: value.anyTime ? toInstant(e.target.value, localTime(value.startAt)) : null })}
        />
      </Field>
      <Field label="Time" htmlFor={value.anyTime ? 'tp-time' : undefined} error={error}>
        {value.anyTime ? (
          <Input id="tp-time" type="time" value={localTime(value.startAt)} onChange={(e) => onChange({ ...value, startAt: toInstant(value.date, e.target.value) })} className="w-36" />
        ) : search && value.date ? (
          <FreeTimes params={{ ...search, from: value.date, to: value.date, timeZone: detectedTimeZone() }} value={value} onChange={onChange} />
        ) : (
          <p className="text-sm text-muted-foreground">{search ? 'Choose a date first.' : 'Choose a service and provider first.'}</p>
        )}
      </Field>
      <label className="flex items-start gap-2 text-sm">
        <Checkbox className="mt-0.5" checked={value.anyTime} onCheckedChange={(on) => onChange({ ...value, anyTime: on === true, startAt: null })} />
        <span>
          Choose any time
          <span className="block text-xs text-muted-foreground">Ignores working hours, notice and daily limits. Two bookings can never overlap.</span>
        </span>
      </label>
    </div>
  );
}
