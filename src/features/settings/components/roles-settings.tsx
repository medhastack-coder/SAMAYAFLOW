import { useState } from 'react';
import { Loader2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { QueryState } from '@/components/query-state';
import { useRoles, useSaveRoles } from '../hooks';
import type { RolesMatrix } from '../api';

function Matrix({ data }: { data: RolesMatrix }) {
  const [roles, setRoles] = useState(data.roles);
  const save = useSaveRoles();
  const names = Object.keys(roles);
  const dirty = JSON.stringify(roles) !== JSON.stringify(data.roles);
  const toggle = (role: string, i: number) => setRoles((r) => ({ ...r, [role]: r[role].map((v, j) => (j === i ? (v ? 0 : 1) : v)) }));

  return (
    <>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Permission</TableHead>
              {names.map((n) => (
                <TableHead key={n} className="text-center">
                  <span className="inline-flex items-center gap-1">
                    {n}
                    {n === 'Owner' && <Lock className="size-3" />}
                  </span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.permissions.map((p, i) => (
              <TableRow key={p}>
                <TableCell className="font-medium">{p}</TableCell>
                {names.map((n) => (
                  <TableCell key={n} className="text-center">
                    <Checkbox checked={!!roles[n][i]} disabled={n === 'Owner'} onCheckedChange={() => toggle(n, i)} aria-label={`${n}: ${p}`} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="ghost" disabled={!dirty} onClick={() => setRoles(data.roles)}>
          Discard
        </Button>
        <Button disabled={!dirty || save.isPending} onClick={() => save.mutate(roles)}>
          {save.isPending && <Loader2 className="animate-spin" />}
          Save roles
        </Button>
      </div>
    </>
  );
}

export function RolesSettings() {
  const query = useRoles();
  return (
    <Card>
      <CardHeaderRow title="Roles & permissions" description="Owner permissions can't be reduced. The server enforces every change." />
      <CardContent>
        <QueryState query={query}>{(d) => <Matrix key={query.dataUpdatedAt} data={d} />}</QueryState>
      </CardContent>
    </Card>
  );
}
