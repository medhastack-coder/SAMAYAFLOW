import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Download, Repeat, UserPlus, Users, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/input';
import { PageHeader } from '@/components/page-header';
import { SearchInput } from '@/components/search-input';
import { StatCard } from '@/components/stat-card';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useCan } from '@/modules/use-modules';
import { P } from '@/modules/permissions';
import { downloadCsv } from '@/lib/csv';
import { customersApi } from '../api';
import { useCustomerStats } from '../hooks';
import { CustomersTable } from '../components/customers-table';

const TAGS = ['VIP', 'New', 'Package', 'Subscriber'];

export default function CustomersPage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const tag = params.get('tag') ?? '';
  const debouncedQ = useDebouncedValue(q, 250);
  const stats = useCustomerStats();
  const canExport = useCan(P.customersExport);

  const setParam = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };

  const exportCsv = async () => {
    const list = await customersApi.list({ q: debouncedQ || undefined, tag: tag || undefined });
    const n = downloadCsv('customers.csv', [['Name', 'Email', 'Phone', 'Visits', 'Spent', 'Source', 'Tags', 'Since'], ...list.map((c) => [c.name, c.email, c.phone, c.visits, c.spent, c.source, c.tags.join('; '), c.since])]);
    toast.success(`Exported ${n} customers`);
  };

  return (
    <>
      <PageHeader
        title="Customers"
        description="Everyone who has booked with you."
        actions={
          canExport && (
            <Button variant="outline" onClick={() => exportCsv().catch((e: Error) => toast.error(e.message))}>
              <Download />
              Export CSV
            </Button>
          )
        }
      />
      {stats.data && (
        <StaggerGroup className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StaggerItem>
            <StatCard label="Total customers" icon={Users} value={stats.data.total} />
          </StaggerItem>
          <StaggerItem>
            <StatCard label="New this month" icon={UserPlus} value={stats.data.newThisMonth} />
          </StaggerItem>
          <StaggerItem>
            <StatCard label="Returning" icon={Repeat} value={stats.data.returningRate} suffix="%" />
          </StaggerItem>
          <StaggerItem>
            <StatCard label="Avg. lifetime value" icon={Wallet} value={stats.data.lifetimeValue} prefix="$" />
          </StaggerItem>
        </StaggerGroup>
      )}
      <div className="mb-4 flex flex-wrap gap-3">
        <SearchInput
          className="w-full sm:w-72"
          placeholder="Search name, email or phone…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setParam('q', e.target.value);
          }}
          aria-label="Search customers"
        />
        <NativeSelect value={tag} onChange={(e) => setParam('tag', e.target.value)} className="w-40" aria-label="Filter by tag">
          <option value="">All tags</option>
          {TAGS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </NativeSelect>
      </div>
      <CustomersTable q={debouncedQ} tag={tag} />
    </>
  );
}
