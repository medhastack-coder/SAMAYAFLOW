import { useState } from 'react';
import { AnimatePresence, motion, Reorder, useDragControls } from 'motion/react';
import { ArrowRight, GripVertical, Loader2, Lock, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import type { FormField, FormFieldType } from '@/types/domain';
import { useIntakeForm, useRoutingRules, useSaveIntakeForm } from '../hooks';
import { FieldPreview } from '../components/field-preview';

const TYPES: { type: FormFieldType; label: string; options?: string[] }[] = [
  { type: 'text', label: 'Short text' },
  { type: 'long-text', label: 'Long text' },
  { type: 'email', label: 'Email' },
  { type: 'phone', label: 'Phone' },
  { type: 'dropdown', label: 'Dropdown', options: ['Option 1', 'Option 2'] },
  { type: 'checkbox', label: 'Checkboxes', options: ['Option 1', 'Option 2'] },
  { type: 'radio', label: 'Single choice', options: ['Option 1', 'Option 2'] },
  { type: 'file', label: 'File upload' },
  { type: 'consent', label: 'Consent' },
  { type: 'hidden', label: 'Hidden (UTM)' },
];
const typeLabel = (t: FormFieldType) => TYPES.find((x) => x.type === t)?.label ?? t;

function FieldRow({ field, onChange, onRemove }: { field: FormField; onChange: (f: FormField) => void; onRemove: () => void }) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={field}
      dragListener={false}
      dragControls={controls}
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      whileDrag={{ scale: 1.02, boxShadow: '0 8px 24px rgb(0 0 0 / 0.12)' }}
      className="relative rounded-lg border bg-card"
    >
      <div className="flex items-center gap-2 p-2.5">
        <button onPointerDown={(e) => controls.start(e)} className="cursor-grab touch-none rounded p-1 text-muted-foreground hover:bg-accent active:cursor-grabbing" aria-label={`Drag ${field.label}`}>
          <GripVertical className="size-4" />
        </button>
        <Input value={field.label} onChange={(e) => onChange({ ...field, label: e.target.value })} disabled={field.locked} className="h-8 flex-1" aria-label="Field label" />
        <Badge variant="outline" className="hidden font-normal sm:inline-flex">
          {typeLabel(field.type)}
        </Badge>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Switch checked={field.required} onCheckedChange={(required) => onChange({ ...field, required })} disabled={field.locked} />
          <span className="hidden md:inline">Required</span>
        </label>
        {field.locked ? (
          <span className="grid size-8 place-items-center text-muted-foreground" title="Always collected">
            <Lock className="size-3.5" />
          </span>
        ) : (
          <Button variant="ghost-destructive" size="icon-sm" onClick={onRemove} aria-label={`Remove ${field.label}`}>
            <Trash2 />
          </Button>
        )}
      </div>
    </Reorder.Item>
  );
}

function Builder({ initial }: { initial: FormField[] }) {
  const [fields, setFields] = useState(initial);
  const save = useSaveIntakeForm();
  const dirty = JSON.stringify(fields) !== JSON.stringify(initial);

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
      <Card>
        <CardHeaderRow
          title="Intake form"
          description="Drag to reorder. Name and email are always collected."
          action={
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Plus />
                  Add field
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {TYPES.map((t) => (
                  <DropdownMenuItem key={t.type} onSelect={() => setFields((f) => [...f, { id: 'f' + Date.now(), label: t.label, type: t.type, required: false, options: t.options }])}>
                    {t.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          }
        />
        <CardContent>
          <Reorder.Group axis="y" values={fields} onReorder={setFields} className="space-y-2">
            <AnimatePresence initial={false}>
              {fields.map((f) => (
                <FieldRow key={f.id} field={f} onChange={(next) => setFields((all) => all.map((x) => (x.id === f.id ? next : x)))} onRemove={() => setFields((all) => all.filter((x) => x.id !== f.id))} />
              ))}
            </AnimatePresence>
          </Reorder.Group>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" disabled={!dirty} onClick={() => setFields(initial)}>
              Discard
            </Button>
            <Button disabled={!dirty || save.isPending} onClick={() => save.mutate(fields)}>
              {save.isPending && <Loader2 className="animate-spin" />}
              Publish form
            </Button>
          </div>
        </CardContent>
      </Card>
      <Card className="h-fit xl:sticky xl:top-20">
        <CardHeaderRow title="Preview" description="What customers see in the Details step." />
        <CardContent>
          <motion.div layout className="space-y-4 rounded-lg border bg-muted/30 p-4">
            {fields.map((f) => (
              <motion.div key={f.id} layout="position">
                <FieldPreview field={f} />
              </motion.div>
            ))}
          </motion.div>
        </CardContent>
      </Card>
    </div>
  );
}

function RoutingRules() {
  const query = useRoutingRules();
  return (
    <Card className="mt-6">
      <CardHeaderRow title="Routing rules" description="Send customers to the right service based on their answers." />
      <CardContent>
        <QueryState query={query}>
          {(rules) => (
            <div className="space-y-2">
              {rules.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center gap-2 rounded-lg border p-3 text-sm">
                  <span className="text-muted-foreground">If</span>
                  {r.conditions.map(([field, op, value], i) => (
                    <span key={i} className="flex items-center gap-2">
                      {i > 0 && <Badge variant="secondary">{r.join}</Badge>}
                      <span className="rounded-md bg-muted px-2 py-0.5">
                        {field} <span className="text-muted-foreground">{op}</span> {value}
                      </span>
                    </span>
                  ))}
                  <ArrowRight className="size-4 text-muted-foreground" />
                  <span className="font-medium">{r.target}</span>
                </div>
              ))}
            </div>
          )}
        </QueryState>
      </CardContent>
    </Card>
  );
}

export default function FormsPage() {
  const query = useIntakeForm();
  return (
    <>
      <PageHeader title="Booking forms" description="Questions customers answer when they book." />
      <QueryState query={query}>{(fields) => <Builder key={query.dataUpdatedAt} initial={fields} />}</QueryState>
      <RoutingRules />
    </>
  );
}
