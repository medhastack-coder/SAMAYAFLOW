import { z } from 'zod';

// Browser-side checks are for UX only; the API validates every field again.
export const loginSchema = z.object({
  email: z.email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
  remember: z.boolean(),
});

const newPassword = z.string().min(12, 'Use at least 12 characters').max(128, 'Use at most 128 characters');

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, 'Required'),
  lastName: z.string().trim().min(1, 'Required'),
  email: z.email('Enter a valid work email'),
  password: newPassword,
  terms: z.literal(true, { error: 'Please accept the terms to continue' }),
});

export const workspaceSchema = z.object({
  name: z.string().trim().min(2, 'Enter your business name').max(120, 'Use at most 120 characters'),
  industry: z.string(),
  timeZone: z.string(),
});

export const emailSchema = z.object({ email: z.email('Enter a valid email address') });

export const newPasswordSchema = z.object({ password: newPassword });

export type NewPasswordValues = z.infer<typeof newPasswordSchema>;
export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type WorkspaceValues = z.infer<typeof workspaceSchema>;

/** 0–4: length, mixed case, digit, symbol */
export const passwordScore = (v: string) =>
  [v.length >= 12, /[a-z]/.test(v) && /[A-Z]/.test(v), /\d/.test(v), /[^A-Za-z0-9]/.test(v)].filter(Boolean).length;
