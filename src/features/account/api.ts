import { post, put } from '@/services/api/client';

type RecoveryCodes = { data: { recoveryCodes: string[] } };

export const accountApi = {
  changePassword: (body: { currentPassword: string; password: string }) => put<void>('/me/password', body),
  startTwoFactor: (currentPassword: string) => post<{ data: { otpauthUrl: string; secret: string } }>('/me/2fa', { currentPassword }).then((r) => r.data),
  confirmTwoFactor: (code: string) => post<RecoveryCodes>('/me/2fa/confirm', { code }).then((r) => r.data.recoveryCodes),
  renewRecoveryCodes: (currentPassword: string) => post<RecoveryCodes>('/me/2fa/recovery-codes', { currentPassword }).then((r) => r.data.recoveryCodes),
  turnOffTwoFactor: (body: { currentPassword: string; code: string }) => post<void>('/me/2fa/disable', body),
};
