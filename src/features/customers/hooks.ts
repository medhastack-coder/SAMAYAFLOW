import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { customersApi, type CustomerInput } from './api';

export function useCustomers(params: { q?: string; page?: number; perPage?: number } = {}, enabled = true) {
  return useQuery({ queryKey: ['customers', 'list', params], queryFn: () => customersApi.list(params), placeholderData: keepPreviousData, enabled });
}

export function useCustomer(id: string | null) {
  return useQuery({ queryKey: ['customers', 'detail', id], queryFn: () => customersApi.get(id!), enabled: !!id });
}

export function useSaveCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: CustomerInput }) => (id ? customersApi.update(id, body) : customersApi.create(body)),
    onSuccess: (c, vars) => {
      toast.success(vars.id ? 'Customer updated' : `${c.name} added`);
      return qc.invalidateQueries({ queryKey: ['customers'] });
    },
    // The form shows the message beside its field
    onError: () => {},
  });
}

export function useAnonymiseCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: customersApi.anonymise,
    onSuccess: (_r, id) => {
      toast.success('Personal details deleted');
      qc.removeQueries({ queryKey: ['customers', 'detail', id] });
      return Promise.all([['customers', 'list'], ['bookings']].map((queryKey) => qc.invalidateQueries({ queryKey })));
    },
  });
}
