import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs } from '@/components/ui/tabs';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { AppIcon } from '@/components/icons';
import { StatusBadge } from '@/components/status-badge';
import { SearchInput } from '@/components/search-input';
import { spring } from '@/design-system/motion';
import type { Integration } from '@/types/domain';
import { useIntegrations, useSetIntegration } from '../hooks';

function IntegrationCard({ i }: { i: Integration }) {
  const set = useSetIntegration();
  const [confirm, confirmDialog] = useConfirm();
  const busy = set.isPending;
  const onClick = async () => {
    if (i.connected && !(await confirm({ title: `Disconnect ${i.name}?`, description: 'Syncing stops right away. You can reconnect at any time.', confirmLabel: 'Disconnect', destructive: true }))) return;
    set.mutate({ id: i.id, connect: !i.connected });
  };
  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={spring.gentle}>
      <Card className="h-full transition-shadow hover:shadow-md">
        <CardContent className="flex h-full flex-col pt-6">
          <div className="flex items-start justify-between">
            <span className="grid size-10 place-items-center rounded-lg border bg-muted/40">
              <AppIcon name={i.icon} className="size-5" />
            </span>
            {i.connected && <StatusBadge status="connected" />}
          </div>
          <p className="mt-3 font-medium">{i.name}</p>
          <p className="text-sm text-muted-foreground">{i.category}</p>
          <div className="mt-auto pt-4">
            <Button variant={i.connected ? 'outline' : 'default'} size="sm" className="w-full" disabled={busy} onClick={onClick}>
              {busy && <Loader2 className="animate-spin" />}
              {i.connected ? 'Disconnect' : 'Connect'}
            </Button>
          </div>
        </CardContent>
      </Card>
      {confirmDialog}
    </motion.div>
  );
}

export default function IntegrationsPage() {
  const query = useIntegrations();
  const [category, setCategory] = useState('All');
  const [q, setQ] = useState('');

  return (
    <>
      <PageHeader title="Integrations" description="Connect calendars, video, payments and your CRM." />
      <QueryState query={query}>
        {(list) => {
          const categories = ['All', ...new Set(list.map((i) => i.category))];
          const shown = list.filter((i) => (category === 'All' || i.category === category) && i.name.toLowerCase().includes(q.toLowerCase()));
          return (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="max-w-full overflow-x-auto">
                  <Tabs aria-label="Category" value={category} onValueChange={setCategory} items={categories.map((c) => ({ value: c, label: c }))} />
                </div>
                <SearchInput className="w-full sm:w-60" placeholder="Search integrations…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search integrations" />
              </div>
              <motion.div layout className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                <AnimatePresence>
                  {shown.map((i) => (
                    <IntegrationCard key={i.id} i={i} />
                  ))}
                </AnimatePresence>
              </motion.div>
            </>
          );
        }}
      </QueryState>
    </>
  );
}
