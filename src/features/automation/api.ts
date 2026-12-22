import { get, patch } from '@/services/api/client';
import type { Workflow } from '@/types/domain';

export interface WorkflowRun {
  id: string;
  workflow: string;
  detail: string;
  ok: boolean;
  retry: string;
  time: string;
}

export const automationApi = {
  list: () => get<Workflow[]>('/workflows'),
  setActive: (id: string, active: boolean) => patch<Workflow>(`/workflows/${id}`, { active }),
  log: () => get<WorkflowRun[]>('/workflows/log'),
};
