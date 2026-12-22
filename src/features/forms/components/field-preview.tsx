import { Upload } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { FormField } from '@/types/domain';

/** How a field looks to the customer on the booking page (read-only preview). */
export function FieldPreview({ field: f }: { field: FormField }) {
  if (f.type === 'hidden') return null;
  if (f.type === 'consent')
    return (
      <label className="flex items-center gap-2 text-sm">
        <Checkbox disabled />
        {f.label}
        {f.required && <span className="text-destructive">*</span>}
      </label>
    );
  return (
    <div className="space-y-1.5">
      <Label>
        {f.label}
        {f.required && <span className="text-destructive">*</span>}
      </Label>
      {f.type === 'long-text' ? (
        <Textarea disabled rows={2} />
      ) : f.type === 'dropdown' ? (
        <NativeSelect disabled>
          {f.options?.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </NativeSelect>
      ) : f.type === 'checkbox' || f.type === 'radio' ? (
        <div className="flex flex-wrap gap-3">
          {f.options?.map((o) => (
            <label key={o} className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Checkbox disabled className={f.type === 'radio' ? 'rounded-full' : undefined} />
              {o}
            </label>
          ))}
        </div>
      ) : f.type === 'file' ? (
        <div className="flex items-center justify-center gap-2 rounded-md border border-dashed py-4 text-sm text-muted-foreground">
          <Upload className="size-4" />
          Upload a file
        </div>
      ) : (
        <Input disabled type={f.type === 'email' ? 'email' : f.type === 'phone' ? 'tel' : 'text'} />
      )}
    </div>
  );
}
