import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Briefcase, Dumbbell, GraduationCap, House, LoaderCircle, Scale, Scissors, Shapes, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect } from '@/components/ui/input';
import { SelectableCard } from '@/components/selectable-card';
import { currentZoneName, detectedTimeZone } from '@/lib/format';
import { useSessionStore } from '@/stores/session-store';
import { useCreateWorkspace } from '../hooks';
import { workspaceSchema, type WorkspaceValues } from '../schemas';
import { showServerErrors } from '../form-errors';
import { AuthHeading } from '../components/auth-heading';
import { SignUpSteps } from '../components/sign-up-steps';

const INDUSTRIES = [
  [Scissors, 'beauty', 'Beauty'],
  [Dumbbell, 'fitness', 'Fitness'],
  [GraduationCap, 'education', 'Education'],
  [Users, 'recruitment', 'Recruitment'],
  [Briefcase, 'consulting', 'Consulting'],
  [Scale, 'professional', 'Professional'],
  [House, 'home_services', 'Home services'],
  [Shapes, 'other', 'Other'],
] as const;

const zones = () => {
  const tz = detectedTimeZone();
  const all = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone').map(currentZoneName) : [tz, 'UTC'];
  return all.includes(tz) ? all : [tz, ...all];
};

export default function CreateWorkspacePage() {
  const navigate = useNavigate();
  const signedIn = useSessionStore((s) => s.signedIn);
  const [tzList] = useState(zones);
  const { register, handleSubmit, control, setError, formState } = useForm<WorkspaceValues>({
    resolver: zodResolver(workspaceSchema),
    defaultValues: { name: '', industry: 'beauty', timeZone: detectedTimeZone() },
  });
  const create = useCreateWorkspace();
  const e = formState.errors;

  useEffect(() => {
    document.title = 'Set up your workspace — Slotra';
  }, []);

  if (!signedIn) return <Navigate to="/login?next=/welcome" replace />;

  const submit = (values: WorkspaceValues) =>
    create.mutate(values, {
      onSuccess: () => {
        toast.success('Workspace created');
        navigate('/app', { replace: true });
      },
      onError: (err) => showServerErrors(err, ['name', 'timeZone'], setError),
    });

  return (
    <section>
      <SignUpSteps current="workspace" />
      <form onSubmit={handleSubmit(submit)} className="grid gap-4" noValidate>
        <AuthHeading title="Set up your workspace" subtitle="You can change this later in Settings." />
        <Field label="Business name" htmlFor="w-name" error={e.name?.message}>
          <Input id="w-name" placeholder="Glow Studio" autoComplete="organization" aria-invalid={!!e.name} {...register('name')} />
        </Field>
        <Field label="Industry">
          <Controller
            control={control}
            name="industry"
            render={({ field }) => (
              <div role="radiogroup" aria-label="Industry" className="grid grid-cols-2 gap-2">
                {INDUSTRIES.map(([Icon, value, label]) => (
                  <SelectableCard key={value} selected={field.value === value} onClick={() => field.onChange(value)} className="flex items-center gap-2 px-3 py-2.5 text-xs font-medium">
                    <Icon className="size-4" />
                    {label}
                  </SelectableCard>
                ))}
              </div>
            )}
          />
        </Field>
        <Field label="Time zone" htmlFor="w-tz" error={e.timeZone?.message}>
          <NativeSelect id="w-tz" {...register('timeZone')}>
            {tzList.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </NativeSelect>
        </Field>
        <Button type="submit" className="w-full" disabled={create.isPending}>
          {create.isPending && <LoaderCircle className="animate-spin" />}
          Create workspace
        </Button>
      </form>
    </section>
  );
}
