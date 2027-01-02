import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { sessionKey } from '@/features/auth/hooks';
import { ApiError } from '@/services/api/client';
import { useSessionStore } from '@/stores/session-store';
import { bookingPagesApi } from './api';

const usePageKey = () => ['pages', 'settings', useSessionStore((s) => s.workspaceId)];

export function usePageSettings(enabled = true) {
  return useQuery({ queryKey: usePageKey(), queryFn: bookingPagesApi.settings, enabled });
}

export function useSavePageSettings() {
  const qc = useQueryClient();
  const key = usePageKey();
  return useMutation({
    mutationFn: bookingPagesApi.saveSettings,
    onSuccess: (data) => {
      qc.setQueryData(key, data);
      // The session and the customers' view both carry the address
      void qc.invalidateQueries({ queryKey: sessionKey });
      void qc.invalidateQueries({ queryKey: ['public'] });
    },
    // The screen shows these two next to what has to change
    onError: (err) => !(err instanceof ApiError && (err.fields || err.code === 'page_not_ready')) && toast.error(err.message),
  });
}

/** The full address customers open */
export const pageUrl = (slug: string) => `${window.location.origin}/book/${slug}`;
