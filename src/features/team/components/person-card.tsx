import { useNavigate } from 'react-router';
import { Archive, CalendarPlus, Clock, Mail, MoreHorizontal, Pencil, ShieldCheck, ShieldOff, UserCheck, UserX } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';
import { StatusBadge } from '@/components/status-badge';
import { UserAvatar } from '@/components/user-avatar';
import type { MemberRole, Person } from '../api';
import { useArchivePerson, useSetAccepting, useSetMembership } from '../hooks';

const ROLE = { owner: 'Owner', admin: 'Admin', staff: 'Employee' } as const;

interface PersonCardProps {
  person: Person;
  isYou: boolean;
  /** Only the owner may change admins */
  isOwner: boolean;
  serviceNames: string[];
  onEdit: () => void;
  onInvite: () => void;
}

export function PersonCard({ person: p, isYou, isOwner, serviceNames, onEdit, onInvite }: PersonCardProps) {
  const navigate = useNavigate();
  const setAccepting = useSetAccepting();
  const setMembership = useSetMembership();
  const archive = useArchivePerson();
  const [confirm, confirmDialog] = useConfirm();

  const invited = p.membershipStatus === 'invited';
  const member = p.role && !invited;
  const manageable = member && p.role !== 'owner' && !isYou && (isOwner || p.role !== 'admin');
  const change = (role: MemberRole, status: 'active' | 'suspended') => setMembership.mutate({ id: p.id, role, status });

  const suspend = async () => {
    const ok = await confirm({ title: `Suspend ${p.name}?`, description: `They are signed out of this workspace at once.${p.isProvider ? ' Customers can still book them until you turn that off.' : ''} You can let them back in later.`, confirmLabel: 'Suspend', destructive: true });
    if (ok) change(p.role as MemberRole, 'suspended');
  };
  const makeAdmin = async () => {
    if (await confirm({ title: `Make ${p.name} an admin?`, description: 'Admins can see every booking and customer, and change services, hours and the team.', confirmLabel: 'Make admin' })) change('admin', 'active');
  };
  const remove = async () => {
    const ok = await confirm({ title: `Stop bookings for ${p.name}?`, description: `They leave the list of people customers can book. Past bookings are kept.${member ? ' Their login stays.' : ''}`, confirmLabel: 'Archive', destructive: true });
    if (ok) archive.mutate(p.id);
  };

  return (
    <Card className="h-full">
      {confirmDialog}
      <CardContent className="flex h-full flex-col pt-6">
        <div className="flex items-start gap-2">
          <UserAvatar name={p.name} className="size-12 text-sm" />
          <div className="ml-auto flex flex-wrap justify-end gap-1.5">
            {p.role && <Badge variant={p.role === 'staff' ? 'secondary' : 'outline'}>{ROLE[p.role]}</Badge>}
            {(invited || p.membershipStatus === 'suspended') && <StatusBadge status={invited ? 'invited' : 'suspended'} />}
          </div>
          {(p.isProvider || !invited) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" className="-mr-2" aria-label={`Actions for ${p.name}`}>
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {p.isProvider ? (
                  <>
                    <DropdownMenuItem onSelect={onEdit}>
                      <Pencil />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => navigate(`/app/availability?member=${p.id}`)}>
                      <Clock />
                      Working hours
                    </DropdownMenuItem>
                  </>
                ) : (
                  <DropdownMenuItem onSelect={onEdit}>
                    <CalendarPlus />
                    Let them take bookings
                  </DropdownMenuItem>
                )}
                {!member && (
                  <DropdownMenuItem onSelect={onInvite}>
                    <Mail />
                    {invited ? 'Send a new invitation' : 'Invite to sign in'}
                  </DropdownMenuItem>
                )}
                {manageable && (
                  <>
                    <DropdownMenuSeparator />
                    {isOwner && p.membershipStatus === 'active' && (
                      <DropdownMenuItem onSelect={() => (p.role === 'admin' ? change('staff', 'active') : void makeAdmin())}>
                        {p.role === 'admin' ? <ShieldOff /> : <ShieldCheck />}
                        {p.role === 'admin' ? 'Make employee' : 'Make admin'}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onSelect={() => (p.membershipStatus === 'suspended' ? change(p.role as MemberRole, 'active') : void suspend())}>
                      {p.membershipStatus === 'suspended' ? <UserCheck /> : <UserX />}
                      {p.membershipStatus === 'suspended' ? 'Let them back in' : 'Suspend access'}
                    </DropdownMenuItem>
                  </>
                )}
                {p.isProvider && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => void remove()}>
                      <Archive />
                      Archive
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        <p className="mt-3 truncate font-semibold">
          {p.name}
          {isYou && <span className="font-normal text-muted-foreground"> (you)</span>}
        </p>
        {p.title && <p className="truncate text-sm text-muted-foreground">{p.title}</p>}
        {p.email && p.email !== p.name && <p className="truncate text-xs text-muted-foreground">{p.email}</p>}
        <div className="mt-4 flex flex-wrap gap-1">
          {serviceNames.map((s) => (
            <Badge key={s} variant="outline" className="max-w-full truncate font-normal">
              {s}
            </Badge>
          ))}
          {p.isProvider && !serviceNames.length && <p className="text-xs text-muted-foreground">No services yet</p>}
        </div>
        <div className="mt-auto pt-5">
          {p.isProvider ? (
            <label className="flex items-center justify-between text-sm">
              Accepting bookings
              <Switch checked={p.acceptingBookings} disabled={setAccepting.isPending} onCheckedChange={(acceptingBookings) => setAccepting.mutate({ id: p.id, acceptingBookings })} />
            </label>
          ) : (
            <p className="text-sm text-muted-foreground">{invited ? 'Has not accepted yet' : 'Takes no bookings'}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
