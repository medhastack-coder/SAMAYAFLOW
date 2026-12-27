import { z } from 'zod';
import { newPasswordSchema } from '@/features/auth/schemas';

const currentPassword = z.string().min(1, 'Enter your current password');

export const changePasswordSchema = newPasswordSchema.extend({ currentPassword });
export const checkPasswordSchema = z.object({ currentPassword, code: z.string().trim() });
export const codeSchema = z.object({ code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code') });

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
export type CheckPasswordValues = z.infer<typeof checkPasswordSchema>;
export type CodeValues = z.infer<typeof codeSchema>;
