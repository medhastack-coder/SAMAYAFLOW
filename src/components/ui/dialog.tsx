import * as React from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ease, spring } from '@/design-system/motion';

/**
 * Radix Dialog (focus trap, Escape, aria) with motion enter/exit.
 * Dialogs are always controlled so AnimatePresence can run exit animations.
 */
const OpenContext = React.createContext(false);

interface RootProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

export function Dialog({ open, onOpenChange, children }: RootProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <OpenContext.Provider value={open}>{children}</OpenContext.Provider>
    </DialogPrimitive.Root>
  );
}

function Overlay() {
  return (
    <DialogPrimitive.Overlay asChild forceMount>
      <motion.div
        className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      />
    </DialogPrimitive.Overlay>
  );
}

function CloseButton() {
  return (
    <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm p-1 text-muted-foreground opacity-70 outline-none transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring/50">
      <X className="size-4" />
      <span className="sr-only">Close</span>
    </DialogPrimitive.Close>
  );
}

interface ContentProps extends Omit<React.ComponentProps<typeof DialogPrimitive.Content>, 'asChild' | 'forceMount'> {
  /** "top" places the dialog near the top of the screen, like a command palette */
  position?: 'center' | 'top';
  hideClose?: boolean;
}

export function DialogContent({ className, children, position = 'center', hideClose, ...props }: ContentProps) {
  const open = React.useContext(OpenContext);
  return (
    <AnimatePresence>
      {open && (
        <DialogPrimitive.Portal forceMount>
          <Overlay />
          <div className={cn('pointer-events-none fixed inset-0 z-50 grid justify-items-center p-4', position === 'top' ? 'items-start pt-[12vh]' : 'items-center')}>
            <DialogPrimitive.Content asChild forceMount {...props}>
              <motion.div
                className={cn(
                  'pointer-events-auto relative max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-lg border bg-background p-6 shadow-2xl outline-none',
                  className,
                )}
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0, transition: spring.gentle }}
                exit={{ opacity: 0, scale: 0.97, y: 6, transition: { duration: 0.15, ease: ease.inOut } }}
              >
                {children}
                {!hideClose && <CloseButton />}
              </motion.div>
            </DialogPrimitive.Content>
          </div>
        </DialogPrimitive.Portal>
      )}
    </AnimatePresence>
  );
}

export function SheetContent({ className, children, ...props }: Omit<ContentProps, 'position'>) {
  const open = React.useContext(OpenContext);
  return (
    <AnimatePresence>
      {open && (
        <DialogPrimitive.Portal forceMount>
          <Overlay />
          <DialogPrimitive.Content asChild forceMount {...props}>
            <motion.div
              className={cn('fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-md flex-col border-l bg-background shadow-2xl outline-none', className)}
              initial={{ x: '100%' }}
              animate={{ x: 0, transition: { duration: 0.4, ease: ease.drawer } }}
              exit={{ x: '100%', transition: { duration: 0.25, ease: ease.inOut } }}
            >
              {children}
              <CloseButton />
            </motion.div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      )}
    </AnimatePresence>
  );
}

export function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-1.5 pr-6', className)} {...props} />;
}

export function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)} {...props} />;
}

export function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title className={cn('text-lg font-semibold leading-none tracking-tight', className)} {...props} />;
}

export function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description className={cn('text-sm text-muted-foreground', className)} {...props} />;
}

export const DialogClose = DialogPrimitive.Close;

/** Sheets share the Dialog root; these aliases keep call sites readable */
export const Sheet = Dialog;
export const SheetTitle = DialogTitle;
export const SheetDescription = DialogDescription;
