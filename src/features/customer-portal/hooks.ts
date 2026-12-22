import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSessionStore } from '@/stores/session-store';
import { portalApi, type PortalProfile } from './api';

export const portalKeys = {
  all: ['portal'] as const,
  me: ['portal', 'me'] as const,
  appointments: ['portal', 'appointments'] as const,
  slots: (id: string, date: string) => ['portal', 'slots', id, date] as const,
  summary: ['portal', 'summary'] as const,
  invoices: ['portal', 'invoices'] as const,
  files: ['portal', 'files'] as const,
};

const useSignedIn = () => !!useSessionStore((s) => s.customerToken);

export function useRequestMagicLink() {
  return useMutation({ mutationFn: portalApi.requestMagicLink });
}

export function useCreatePortalSession() {
  const setToken = useSessionStore((s) => s.setCustomerToken);
  return useMutation({ mutationFn: portalApi.createSession, onSuccess: ({ token }) => setToken(token) });
}

export function usePortalSignOut() {
  const qc = useQueryClient();
  const setToken = useSessionStore((s) => s.setCustomerToken);
  return () => {
    setToken(null);
    qc.removeQueries({ queryKey: portalKeys.all });
  };
}

export function usePortalProfile() {
  return useQuery({ queryKey: portalKeys.me, queryFn: portalApi.me, enabled: useSignedIn() });
}

export function useUpdatePortalProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<PortalProfile>) => portalApi.updateMe(body),
    onSuccess: (data) => qc.setQueryData(portalKeys.me, data),
  });
}

export function usePortalAppointments() {
  return useQuery({ queryKey: portalKeys.appointments, queryFn: portalApi.appointments, enabled: useSignedIn() });
}

export function useCancelAppointment() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: portalApi.cancel, onSuccess: () => qc.invalidateQueries({ queryKey: portalKeys.appointments }) });
}

export function useRescheduleSlots(id: string | null, date: string) {
  return useQuery({ queryKey: portalKeys.slots(id ?? '', date), queryFn: () => portalApi.slots(id!, date), enabled: !!id });
}

export function useReschedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, start }: { id: string; start: string }) => portalApi.reschedule(id, start),
    onSuccess: () => qc.invalidateQueries({ queryKey: portalKeys.appointments }),
  });
}

export function usePortalSummary() {
  return useQuery({ queryKey: portalKeys.summary, queryFn: portalApi.summary, enabled: useSignedIn() });
}

export function useCancelSubscription() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: portalApi.cancelSubscription, onSuccess: () => qc.invalidateQueries({ queryKey: portalKeys.summary }) });
}

export function useInvoices() {
  return useQuery({ queryKey: portalKeys.invoices, queryFn: portalApi.invoices, enabled: useSignedIn() });
}

export function usePortalFiles() {
  return useQuery({ queryKey: portalKeys.files, queryFn: portalApi.files, enabled: useSignedIn() });
}

export function useRequestDataDeletion() {
  return useMutation({ mutationFn: portalApi.requestDataDeletion });
}
