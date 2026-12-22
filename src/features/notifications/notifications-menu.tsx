import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, CalendarPlus, CalendarX, Clock, CreditCard, UserPlus, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { AppNotification } from '@/types/domain';
import { notificationsApi } from './api';

const ICON: Record<AppNotification['kind'], LucideIcon> = {
  booked: CalendarPlus,
  approval: Clock,
  payment: CreditCard,
  cancelled: CalendarX,
  member: UserPlus,
};

export function NotificationsMenu() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['notifications'], queryFn: notificationsApi.list, refetchInterval: 60_000 });
  const markRead = useMutation({
    mutationFn: notificationsApi.markAllRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
  const items = data?.items ?? [];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="relative" aria-label="Notifications">
          <Bell />
          <AnimatePresence>
            {data?.unread && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="absolute right-1.5 top-1.5 size-2 rounded-full bg-destructive ring-2 ring-background"
              />
            )}
          </AnimatePresence>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          <button className="text-xs text-muted-foreground hover:text-foreground disabled:opacity-50" disabled={!items.length || markRead.isPending} onClick={() => markRead.mutate()}>
            Mark all as read
          </button>
        </div>
        <div className="max-h-80 divide-y overflow-y-auto text-sm">
          {items.length === 0 && <p className="px-4 py-8 text-center text-muted-foreground">You're all caught up</p>}
          {items.map((n, i) => {
            const Icon = ICON[n.kind];
            return (
              <motion.div key={n.id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="flex gap-3 px-4 py-3 hover:bg-muted/50">
                <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div>
                  <p>
                    <b>{n.title}</b> {n.detail}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{n.time}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
