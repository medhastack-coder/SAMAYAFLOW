import { PageHeader } from '@/components/page-header';
import { PageSkeleton } from '@/components/query-state';
import { useSession } from '@/features/auth/hooks';
import { AvailabilityEditor } from '@/features/availability/components/availability-editor';

export default function StaffAvailabilityPage() {
  const session = useSession();
  const memberId = session.data?.memberId;
  return (
    <>
      <PageHeader title="My availability" description="When customers can book you." />
      {memberId ? <AvailabilityEditor memberId={memberId} /> : <PageSkeleton />}
    </>
  );
}
