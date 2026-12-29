import { Checkbox } from '@/components/ui/checkbox';

interface CheckboxListProps {
  label: string;
  options: { id: string; label: string }[];
  value: string[];
  onChange: (ids: string[]) => void;
  /** Shown when there is nothing to choose from */
  empty: string;
}

/** Pick any number of records, such as the providers who offer a service. */
export function CheckboxList({ label, options, value, onChange, empty }: CheckboxListProps) {
  if (!options.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <div role="group" aria-label={label} className="grid max-h-44 gap-1 overflow-y-auto rounded-md border p-2 sm:grid-cols-2">
      {options.map((o) => (
        <label key={o.id} className="flex min-w-0 items-center gap-2 rounded px-1.5 py-1.5 text-sm hover:bg-muted/60">
          <Checkbox checked={value.includes(o.id)} onCheckedChange={(on) => onChange(on === true ? [...value, o.id] : value.filter((id) => id !== o.id))} />
          <span className="truncate">{o.label}</span>
        </label>
      ))}
    </div>
  );
}
