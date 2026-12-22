import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import type { Entitlements, PlanFeature } from '../api';
import { usePlans, useSavePlans } from '../hooks';

function Matrix({ data }: { data: Entitlements }) {
  const [features, setFeatures] = useState(data.features);
  const save = useSavePlans();
  const dirty = JSON.stringify(features) !== JSON.stringify(data.features);
  const setValue = (fi: number, pi: number, v: string | boolean) =>
    setFeatures((all) => all.map((f, i): PlanFeature => (i === fi ? { ...f, values: f.values.map((x, j) => (j === pi ? v : x)) } : f)));

  return (
    <Card className="overflow-hidden">
      <CardHeaderRow title="Entitlements" description="Changes apply to every workspace on the plan." />
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Feature</TableHead>
              {data.plans.map((p) => (
                <TableHead key={p} className="text-center">
                  {p}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {features.map((f, fi) => (
              <TableRow key={f.name}>
                <TableCell className="font-medium">{f.name}</TableCell>
                {f.values.map((v, pi) => (
                  <TableCell key={pi} className="text-center">
                    {typeof v === 'boolean' ? (
                      <Switch checked={v} onCheckedChange={(c) => setValue(fi, pi, c)} aria-label={`${f.name} on ${data.plans[pi]}`} />
                    ) : (
                      <Input value={v} onChange={(e) => setValue(fi, pi, e.target.value)} className="mx-auto h-8 w-28 text-center" aria-label={`${f.name} on ${data.plans[pi]}`} />
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <CardContent className="flex justify-end gap-2 border-t pt-4">
        <Button variant="ghost" disabled={!dirty} onClick={() => setFeatures(data.features)}>
          Discard
        </Button>
        <Button disabled={!dirty || save.isPending} onClick={() => save.mutate(features)}>
          {save.isPending && <Loader2 className="animate-spin" />}
          Save entitlements
        </Button>
      </CardContent>
    </Card>
  );
}

export default function PlansPage() {
  const query = usePlans();
  return (
    <>
      <PageHeader title="Plans" description="What each plan includes." />
      <QueryState query={query}>{(d) => <Matrix key={query.dataUpdatedAt} data={d} />}</QueryState>
    </>
  );
}
