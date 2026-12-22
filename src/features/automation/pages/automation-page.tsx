import { motion } from 'motion/react';
import { CheckCircle2, Mail, MessageCircle, MessageSquare, Webhook, XCircle, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { cn } from '@/lib/utils';
import type { WorkflowAction } from '@/types/domain';
import { useToggleWorkflow, useWorkflowLog, useWorkflows } from '../hooks';

const ACTION_ICON: Record<WorkflowAction, LucideIcon> = { Email: Mail, SMS: MessageSquare, WhatsApp: MessageCircle, Webhook };

function WorkflowLog() {
  const query = useWorkflowLog();
  return (
    <Card className="h-fit">
      <CardHeaderRow title="Recent runs" description="Refreshes every 30 seconds." />
      <CardContent>
        <QueryState query={query}>
          {(runs) => (
            <StaggerGroup className="space-y-3">
              {runs.map((r) => (
                <StaggerItem key={r.id} className="flex items-start gap-3">
                  {r.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{r.workflow}</p>
                    <p className="truncate text-xs text-muted-foreground">{r.detail}</p>
                    {r.retry && <p className="text-xs text-warning">{r.retry}</p>}
                  </div>
                  <span className="text-xs text-muted-foreground">{r.time}</span>
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}
        </QueryState>
      </CardContent>
    </Card>
  );
}

export default function AutomationPage() {
  const query = useWorkflows();
  const toggle = useToggleWorkflow();

  return (
    <>
      <PageHeader title="Automation" description="Reminders, follow-ups and webhooks that run on their own." />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <QueryState query={query}>
          {(workflows) => (
            <StaggerGroup className="space-y-3">
              {workflows.map((w) => (
                <StaggerItem key={w.id}>
                  <Card className={cn('transition-opacity', !w.active && 'opacity-70')}>
                    <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-3 sm:w-56">
                        <motion.span
                          className={cn('grid size-9 place-items-center rounded-lg', w.active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}
                          animate={w.active ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                          transition={{ duration: 0.4 }}
                        >
                          <Zap className="size-4" />
                        </motion.span>
                        <div className="min-w-0">
                          <p className="truncate text-xs text-muted-foreground">When</p>
                          <p className="truncate text-sm font-medium">{w.trigger}</p>
                        </div>
                      </div>
                      <div className="flex flex-1 items-center gap-2">
                        <div className="relative hidden h-px w-10 overflow-hidden bg-border sm:block">
                          {w.active && <motion.span className="absolute inset-y-0 w-3 bg-primary" animate={{ x: [-12, 40] }} transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }} />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{w.name}</p>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {w.actions.map((a) => {
                              const Icon = ACTION_ICON[a];
                              return (
                                <span key={a} className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs text-muted-foreground">
                                  <Icon className="size-3" />
                                  {a}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-5 text-right">
                        <div>
                          <p className="text-sm font-semibold tabular-nums">{w.runs.toLocaleString()}</p>
                          <p className="text-xs text-muted-foreground">runs</p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold tabular-nums">{w.runs ? `${w.success}%` : '—'}</p>
                          <p className="text-xs text-muted-foreground">success</p>
                        </div>
                        <Switch checked={w.active} onCheckedChange={(active) => toggle.mutate({ id: w.id, active })} aria-label={`${w.active ? 'Pause' : 'Turn on'} ${w.name}`} />
                      </div>
                    </CardContent>
                  </Card>
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}
        </QueryState>
        <WorkflowLog />
      </div>
    </>
  );
}
