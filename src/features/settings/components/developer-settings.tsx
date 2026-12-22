import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { Copy, KeyRound, Loader2, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { QueryState } from '@/components/query-state';
import { StatusBadge } from '@/components/status-badge';
import { copyText } from '@/lib/utils';
import { useApiKeys, useCreateApiKey, useRevokeApiKey, useWebhooks } from '../hooks';

function NewKeyDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [name, setName] = useState('');
  const [secret, setSecret] = useState<string | null>(null);
  const create = useCreateApiKey();
  const close = () => {
    onOpenChange(false);
    setName('');
    setSecret(null);
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{secret ? 'Copy your key now' : 'Create API key'}</DialogTitle>
          <DialogDescription>{secret ? "This is the only time it's shown. Store it somewhere safe." : 'Keys can read and write bookings for this workspace.'}</DialogDescription>
        </DialogHeader>
        <AnimatePresence mode="wait" initial={false}>
          {secret ? (
            <motion.div key="secret" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5 flex items-center gap-2 rounded-lg bg-muted p-3">
              <code className="flex-1 break-all font-mono text-xs">{secret}</code>
              <Button size="icon-sm" variant="ghost" aria-label="Copy key" onClick={async () => ((await copyText(secret)) ? toast.success('Copied') : toast.error('Copy failed. Select the key and copy it manually.'))}>
                <Copy />
              </Button>
            </motion.div>
          ) : (
            <motion.div key="form" exit={{ opacity: 0 }} className="mt-5">
              <Field label="Name" htmlFor="key-name" hint="For your reference, e.g. Website">
                <Input id="key-name" value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
            </motion.div>
          )}
        </AnimatePresence>
        <DialogFooter className="mt-6">
          {secret ? (
            <Button onClick={close}>Done</Button>
          ) : (
            <>
              <Button variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button disabled={!name.trim() || create.isPending} onClick={() => create.mutate(name.trim(), { onSuccess: (r) => setSecret(r.secret) })}>
                {create.isPending && <Loader2 className="animate-spin" />}
                Create key
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DeveloperSettings() {
  const keys = useApiKeys();
  const hooks = useWebhooks();
  const revoke = useRevokeApiKey();
  const [creating, setCreating] = useState(false);
  const [confirm, confirmDialog] = useConfirm();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeaderRow
          title="API keys"
          action={
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus />
              New key
            </Button>
          }
        />
        <CardContent>
          <QueryState query={keys}>
            {(list) => (
              <div className="divide-y">
                <AnimatePresence initial={false}>
                  {list.map((k) => (
                    <motion.div key={k.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                      <div className="flex items-center gap-3 py-3">
                        <KeyRound className="size-4 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium">{k.name}</p>
                          <p className="font-mono text-xs text-muted-foreground">{k.masked}</p>
                        </div>
                        <span className="hidden text-xs text-muted-foreground md:inline">{k.scopes}</span>
                        <span className="hidden text-xs text-muted-foreground sm:inline">Expires {k.expires}</span>
                        <Button
                          variant="ghost-destructive"
                          size="icon-sm"
                          aria-label={`Revoke ${k.name}`}
                          onClick={async () => {
                            if (await confirm({ title: `Revoke "${k.name}"?`, description: 'Anything using this key stops working immediately.', confirmLabel: 'Revoke', destructive: true })) revoke.mutate(k.id);
                          }}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </QueryState>
        </CardContent>
      </Card>
      <Card>
        <CardHeaderRow title="Webhooks" description="We POST signed JSON to your endpoint on each event." />
        <CardContent>
          <QueryState query={hooks}>
            {(w) => (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Input value={w.endpoint} readOnly className="font-mono text-xs" aria-label="Endpoint" />
                  <StatusBadge status={w.active ? 'active' : 'suspended'} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {w.events.map((e) => (
                    <Badge key={e} variant="secondary" className="font-mono font-normal">
                      {e}
                    </Badge>
                  ))}
                </div>
                <div className="divide-y rounded-lg border">
                  {w.deliveries.map((d) => (
                    <div key={d.id} className="flex items-center justify-between px-3 py-2 text-sm">
                      <span className="font-mono text-xs">{d.event}</span>
                      <span className="flex items-center gap-3">
                        <Badge variant={d.code < 300 ? 'outline' : 'destructive'}>{d.code}</Badge>
                        <span className="w-16 text-right text-xs text-muted-foreground">{d.time}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </QueryState>
        </CardContent>
      </Card>
      <NewKeyDialog open={creating} onOpenChange={setCreating} />
      {confirmDialog}
    </div>
  );
}
