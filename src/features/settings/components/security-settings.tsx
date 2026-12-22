import { toast } from 'sonner';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { QueryState } from '@/components/query-state';
import { useSaveSecurity, useSecurity } from '../hooks';
import type { SecuritySettings as Security } from '../api';

const OPTIONS: { key: keyof Security; label: string; hint: string }[] = [
  { key: 'twoFactor', label: 'Require two-factor sign-in', hint: 'Everyone in the workspace must use an authenticator code.' },
  { key: 'rateLimit', label: 'Rate-limit public booking', hint: 'Blocks bursts of bookings from one address.' },
  { key: 'sessionTimeout', label: 'Sign out after 30 minutes idle', hint: 'Applies to the admin and staff portals.' },
  { key: 'restrictDownloads', label: 'Restrict customer exports', hint: 'Only owners can download customer data.' },
  { key: 'backups', label: 'Daily encrypted backups', hint: 'Kept for 30 days.' },
  { key: 'retention', label: 'Auto-delete old records', hint: 'Remove customers inactive for 3 years.' },
];

export function SecuritySettings() {
  const query = useSecurity();
  const save = useSaveSecurity();
  return (
    <Card>
      <CardHeaderRow title="Security" description="Changes apply immediately." />
      <CardContent>
        <QueryState query={query}>
          {(s) => (
            <div className="divide-y">
              {OPTIONS.map((o) => (
                <label key={o.key} className="flex cursor-pointer items-center justify-between gap-6 py-3.5">
                  <span>
                    <span className="block text-sm font-medium">{o.label}</span>
                    <span className="block text-xs text-muted-foreground">{o.hint}</span>
                  </span>
                  <Switch checked={s[o.key]} onCheckedChange={(v) => save.mutate({ [o.key]: v }, { onSuccess: () => toast.success(`${o.label}: ${v ? 'on' : 'off'}`) })} />
                </label>
              ))}
            </div>
          )}
        </QueryState>
      </CardContent>
    </Card>
  );
}
