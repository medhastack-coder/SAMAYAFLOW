import { useState } from 'react';
import { Plus, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { SelectableCard } from '@/components/selectable-card';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { useSession } from '@/features/auth/hooks';
import { useServices } from '@/features/services/hooks';
import type { AssignmentMode, Person } from '../api';
import { InviteDialog } from '../components/invite-dialog';
import { PersonCard } from '../components/person-card';
import { PersonDialog } from '../components/person-dialog';
import { useAssignmentMode, useSetAssignmentMode, useTeam } from '../hooks';

const MODES: { value: AssignmentMode; title: string; text: string }[] = [
  { value: 'customer', title: 'Customer chooses', text: 'Customers pick a provider on the booking page.' },
  { value: 'round-robin', title: 'Round robin', text: 'Spread bookings evenly across available providers.' },
  { value: 'collective', title: 'Collective', text: 'Every selected provider must be free at once.' },
  { value: 'manual', title: 'Manual', text: 'Bookings arrive unassigned and you assign them.' },
];

function AssignmentCard() {
  const query = useAssignmentMode();
  const set = useSetAssignmentMode();
  return (
    <Card>
      <CardHeaderRow title="Assignment" description="How bookings are matched to providers." />
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" role="radiogroup" aria-label="Assignment mode">
          {MODES.map((m) => (
            <SelectableCard key={m.value} selected={query.data?.mode === m.value} onClick={() => set.mutate(m.value)} className="p-4">
              <p className="text-sm font-medium">{m.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{m.text}</p>
            </SelectableCard>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function TeamPage() {
  const query = useTeam();
  const services = useServices();
  const session = useSession();
  const [dialog, setDialog] = useState<'person' | 'invite' | null>(null);
  // Kept after closing, so the dialog does not change while it fades out
  const [person, setPerson] = useState<Person | null>(null);
  const isOwner = session.data?.role === 'owner';
  const open = (kind: 'person' | 'invite', who: Person | null) => {
    setPerson(who);
    setDialog(kind);
  };

  return (
    <>
      <PageHeader
        title="Team"
        description="Providers, their services and who's taking bookings."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => open('person', null)}>
              <Plus />
              Add provider
            </Button>
            <Button onClick={() => open('invite', null)}>
              <UserPlus />
              Invite
            </Button>
          </div>
        }
      />
      <div className="space-y-6">
        <QueryState query={query}>
          {(team) => (
            <StaggerGroup className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {team.map((p) => (
                <StaggerItem key={p.id}>
                  <PersonCard
                    person={p}
                    isYou={p.id === session.data?.memberId || (p.membershipStatus !== null && p.email === session.data?.user.email)}
                    isOwner={isOwner}
                    serviceNames={services.data?.filter((s) => p.serviceIds.includes(s.id)).map((s) => s.name) ?? []}
                    onEdit={() => open('person', p)}
                    onInvite={() => open('invite', p)}
                  />
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}
        </QueryState>
        <AssignmentCard />
      </div>
      <PersonDialog open={dialog === 'person'} person={person} onClose={() => setDialog(null)} />
      <InviteDialog open={dialog === 'invite'} provider={person} canInviteAdmin={isOwner} onClose={() => setDialog(null)} />
    </>
  );
}
