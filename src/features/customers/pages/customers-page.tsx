import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/page-header';
import { SearchInput } from '@/components/search-input';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useCan } from '@/modules/use-modules';
import { P } from '@/modules/permissions';
import { CustomerDialog } from '../components/customer-dialog';
import { CustomersTable } from '../components/customers-table';

export default function CustomersPage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [adding, setAdding] = useState(false);
  const debouncedQ = useDebouncedValue(q.trim(), 250);
  const canManage = useCan(P.customersManage);

  return (
    <>
      <PageHeader
        title="Customers"
        description="People who have booked with you or were added by your team."
        actions={
          canManage && (
            <Button onClick={() => setAdding(true)}>
              <UserPlus />
              Add customer
            </Button>
          )
        }
      />
      <SearchInput
        className="mb-4 w-full sm:w-72"
        placeholder="Search name, email or phone…"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setParams(e.target.value ? { q: e.target.value } : {}, { replace: true });
        }}
        aria-label="Search customers"
      />
      <CustomersTable key={debouncedQ} q={debouncedQ} />
      <CustomerDialog open={adding} onClose={() => setAdding(false)} />
    </>
  );
}
