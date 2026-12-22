import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { SearchInput } from '@/components/search-input';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { CustomersTable } from '@/features/customers/components/customers-table';

export default function StaffCustomersPage() {
  const [q, setQ] = useState('');
  const debouncedQ = useDebouncedValue(q, 250);
  return (
    <>
      <PageHeader title="My customers" description="People you've seen or are booked to see." />
      <SearchInput className="mb-4 w-full sm:w-72" placeholder="Search name, email or phone…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" />
      <CustomersTable q={debouncedQ} showSpend={false} />
    </>
  );
}
