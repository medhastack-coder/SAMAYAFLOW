import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'motion/react';
import { Loader2, Mail, Star, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect } from '@/components/ui/input';
import { Progress } from '@/components/ui/misc';
import { Switch } from '@/components/ui/switch';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { SelectableCard } from '@/components/selectable-card';
import { UserAvatar } from '@/components/user-avatar';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { showServerErrors } from '@/features/auth/form-errors';
import { useServices } from '@/features/services/hooks';
import { useAssignmentMode, useInvite, useSetAccepting, useSetAssignmentMode, useTeam } from '../hooks';
import type { AssignmentMode } from '../api';

const MODES: { value: AssignmentMode; title: string; text: string }[] = [
  { value: 'customer', title: 'Customer chooses', text: 'Customers pick a provider on the booking page.' },
  { value: 'round-robin', title: 'Round robin', text: 'Spread bookings evenly across available providers.' },
  { value: 'collective', title: 'Collective', text: 'Every selected provider must be free at once.' },
  { value: 'manual', title: 'Manual', text: 'Bookings arrive unassigned and you assign them.' },
];

const inviteSchema = z.object({ email: z.email('Enter a valid email'), role: z.enum(['admin', 'staff']) });

function InviteDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const invite = useInvite();
  const form = useForm({ resolver: zodResolver(inviteSchema), defaultValues: { email: '', role: 'staff' as const } });
  const submit = form.handleSubmit((v) =>
    invite.mutate(v, {
      onSuccess: () => {
        form.reset();
        onOpenChange(false);
      },
      onError: (err) => showServerErrors(err, ['email'], form.setError),
    }),
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>Invite a team member</DialogTitle>
            <DialogDescription>They'll get an email with a link that works for 7 days.</DialogDescription>
          </DialogHeader>
          <div className="mt-5 space-y-4">
            <Field label="Email" htmlFor="invite-email" error={form.formState.errors.email?.message}>
              <Input id="invite-email" type="email" placeholder="name@company.com" {...form.register('email')} />
            </Field>
            <Field label="Role" htmlFor="invite-role" hint="Admins manage the workspace; employees see their own schedule.">
              <NativeSelect id="invite-role" {...form.register('role')}>
                <option value="staff">Employee</option>
                <option value="admin">Admin</option>
              </NativeSelect>
            </Field>
          </div>
          <DialogFooter className="mt-6">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={invite.isPending}>
              {invite.isPending ? <Loader2 className="animate-spin" /> : <Mail />}
              Send invite
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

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
  const setAccepting = useSetAccepting();
  const [inviting, setInviting] = useState(false);
  const serviceName = (id: string) => services.data?.find((s) => s.id === id)?.name ?? id;

  return (
    <>
      <PageHeader
        title="Team"
        description="Providers, their services and who's taking bookings."
        actions={
          <Button onClick={() => setInviting(true)}>
            <UserPlus />
            Invite
          </Button>
        }
      />
      <div className="space-y-6">
        <QueryState query={query}>
          {(team) => (
            <StaggerGroup className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {team.map((t) => (
                <StaggerItem key={t.id}>
                  <motion.div whileHover={{ y: -3 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }} className="h-full">
                    <Card className="h-full">
                      <CardContent className="flex h-full flex-col pt-6">
                        <div className="flex items-start justify-between">
                          <UserAvatar name={t.name} className="size-12 text-sm" />
                          <Badge variant={t.permission === 'Employee' ? 'secondary' : 'outline'}>{t.permission}</Badge>
                        </div>
                        <p className="mt-3 font-semibold">{t.name}</p>
                        <p className="text-sm text-muted-foreground">{t.role}</p>
                        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                          <Star className="size-3.5 fill-warning text-warning" />
                          {t.rating.toFixed(1)}
                        </p>
                        <div className="mt-4 flex flex-wrap gap-1">
                          {t.services.map((s) => (
                            <Badge key={s} variant="outline" className="font-normal">
                              {serviceName(s)}
                            </Badge>
                          ))}
                        </div>
                        <div className="mt-auto pt-5">
                          <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
                            <span>Utilisation</span>
                            <span className="tabular-nums">{t.utilization}%</span>
                          </div>
                          <Progress value={t.utilization} />
                          <label className="mt-4 flex items-center justify-between text-sm">
                            Accepting bookings
                            <Switch checked={t.accepting} onCheckedChange={(accepting) => setAccepting.mutate({ id: t.id, accepting })} />
                          </label>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}
        </QueryState>
        <AssignmentCard />
      </div>
      <InviteDialog open={inviting} onOpenChange={setInviting} />
    </>
  );
}
