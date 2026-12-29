import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { locationsApi, servicesApi, type LocationInput, type ServiceInput } from './api';

const SERVICES = ['services'] as const;
const LOCATIONS = ['locations'] as const;

/** Services, locations and people list each other, so a change to one refreshes all three. */
function useRefresh() {
  const qc = useQueryClient();
  return () => Promise.all([SERVICES, LOCATIONS, ['team']].map((queryKey) => qc.invalidateQueries({ queryKey })));
}

export function useServices() {
  return useQuery({ queryKey: SERVICES, queryFn: servicesApi.list });
}

export function useSaveService() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: ServiceInput }) => (id ? servicesApi.update(id, body) : servicesApi.create(body)),
    onSuccess: (s, vars) => {
      toast.success(vars.id ? 'Service updated' : `"${s.name}" created`);
      return refresh();
    },
    // The form shows the message beside its field
    onError: () => {},
  });
}

export function useToggleService() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => servicesApi.setActive(id, active),
    onSuccess: (s) => {
      toast.info(`${s.name} ${s.active ? 'published' : 'hidden'}`);
      return refresh();
    },
  });
}

export function useDuplicateService() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: servicesApi.duplicate,
    onSuccess: () => {
      toast.info('Service copied. The copy is hidden until you publish it.');
      return refresh();
    },
  });
}

export function useArchiveService() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: servicesApi.archive,
    onSuccess: () => {
      toast.success('Service archived');
      return refresh();
    },
  });
}

export function useLocations() {
  return useQuery({ queryKey: LOCATIONS, queryFn: locationsApi.list });
}

export function useSaveLocation() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: LocationInput }) => (id ? locationsApi.update(id, body) : locationsApi.create(body)),
    onSuccess: () => {
      toast.success('Location saved');
      return refresh();
    },
    onError: () => {},
  });
}

export function useArchiveLocation() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: locationsApi.archive,
    onSuccess: () => {
      toast.success('Location archived');
      return refresh();
    },
  });
}
