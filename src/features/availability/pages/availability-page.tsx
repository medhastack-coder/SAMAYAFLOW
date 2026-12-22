import { useSearchParams } from 'react-router';
import { Building2 } from 'lucide-react';
import { NativeSelect } from '@/components/ui/input';
import { PageHeader } from '@/components/page-header';
import { useTeam } from '@/features/team/hooks';
import { AvailabilityEditor } from '../components/availability-editor';

export default function AvailabilityPage() {
  const [params, setParams] = useSearchParams();
  const memberId = params.get('member') ?? 'studio';
  const team = useTeam();

  return (
    <>
      <PageHeader
        title="Availability"
        description="Business hours, provider schedules and holidays."
        actions={
          <div className="flex items-center gap-2">
            <Building2 className="size-4 text-muted-foreground" />
            <NativeSelect value={memberId} onChange={(e) => setParams(e.target.value === 'studio' ? {} : { member: e.target.value }, { replace: true })} className="w-56" aria-label="Schedule">
              <option value="studio">Business hours</option>
              {team.data?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </NativeSelect>
          </div>
        }
      />
      <AvailabilityEditor memberId={memberId} />
    </>
  );
}
