import { get, post } from '@/services/api/client';
import type { AppNotification } from '@/types/domain';

export const notificationsApi = {
  list: () => get<{ items: AppNotification[]; unread: boolean }>('/notifications'),
  markAllRead: () => post<{ ok: true }>('/notifications/read'),
};
