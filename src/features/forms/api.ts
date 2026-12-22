import { get, put } from '@/services/api/client';
import type { FormField } from '@/types/domain';

export interface RoutingRule {
  id: string;
  conditions: [string, string, string][];
  join: 'AND' | 'OR' | '';
  target: string;
}

export const formsApi = {
  intake: () => get<FormField[]>('/forms/intake'),
  saveIntake: (fields: FormField[]) => put<FormField[]>('/forms/intake', fields),
  routingRules: () => get<RoutingRule[]>('/forms/routing-rules'),
};
