import { get, post } from '@/services/api/client';
import type { Integration } from '@/types/domain';

export const integrationsApi = {
  list: () => get<Integration[]>('/integrations'),
  setConnected: (id: string, connect: boolean) => post<Integration>(`/integrations/${id}/${connect ? 'connect' : 'disconnect'}`),
};
