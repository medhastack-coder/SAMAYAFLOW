import * as React from 'react';
import { Button } from './button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './dialog';

interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  destructive?: boolean;
}

/**
 * Promise-based confirmation dialog that replaces window.confirm().
 *   const [confirm, confirmDialog] = useConfirm();
 *   if (await confirm({ title: 'Cancel booking?' })) ...
 *   return <>{confirmDialog}...</>
 */
export function useConfirm() {
  const [state, setState] = React.useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);
  const [open, setOpen] = React.useState(false);

  const confirm = React.useCallback(
    (opts: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setState({ ...opts, resolve });
        setOpen(true);
      }),
    [],
  );

  const close = (ok: boolean) => {
    state?.resolve(ok);
    setOpen(false);
  };

  const dialog = (
    <Dialog open={open} onOpenChange={(o) => !o && close(false)}>
      <DialogContent className="max-w-md" hideClose>
        <DialogHeader>
          <DialogTitle>{state?.title}</DialogTitle>
          {state?.description && <DialogDescription>{state.description}</DialogDescription>}
        </DialogHeader>
        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={() => close(false)}>
            Go back
          </Button>
          <Button variant={state?.destructive ? 'destructive' : 'default'} onClick={() => close(true)}>
            {state?.confirmLabel ?? 'Confirm'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  return [confirm, dialog] as const;
}
