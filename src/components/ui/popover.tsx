import * as React from 'react';
import { Popover as PopoverPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;

export function PopoverContent({ className, align = 'end', sideOffset = 6, ...props }: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        align={align}
        sideOffset={sideOffset}
        className={cn('animate-popover z-50 w-72 rounded-md border bg-popover text-popover-foreground shadow-[0_10px_30px_-10px_rgb(0_0_0/0.2),0_4px_6px_-4px_rgb(0_0_0/0.1)] outline-none', className)}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}
