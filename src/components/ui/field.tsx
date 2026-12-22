import * as React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { Label } from './label';

interface FieldProps {
  label?: React.ReactNode;
  htmlFor?: string;
  error?: string;
  hint?: React.ReactNode;
  required?: boolean;
  className?: string;
  /** Rendered on the right of the label row, e.g. "Forgot password?" */
  aside?: React.ReactNode;
  children: React.ReactNode;
}

/** Label + control + validation message. The message slides in and out with motion. */
export function Field({ label, htmlFor, error, hint, required, className, aside, children }: FieldProps) {
  return (
    <div className={cn('grid gap-2', className)}>
      {(label || aside) && (
        <div className="flex items-center justify-between">
          {label && (
            <Label htmlFor={htmlFor}>
              {label}
              {required && <span className="text-destructive">*</span>}
            </Label>
          )}
          {aside}
        </div>
      )}
      {children}
      <AnimatePresence initial={false}>
        {error ? (
          <motion.p
            key="error"
            role="alert"
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            className="-mt-1 text-xs font-medium text-destructive"
          >
            {error}
          </motion.p>
        ) : hint ? (
          <p key="hint" className="-mt-1 text-xs text-muted-foreground">
            {hint}
          </p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
