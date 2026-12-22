import { z } from 'zod';

// Browser-side checks are for UX only; the API validates every field again.
export const loginSchema = z.object({
  email: z.email('Enter a valid email address'),
  password: z.string().min(8, 'Passwords are at least 8 characters'),
  remember: z.boolean(),
});

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, 'Required'),
  lastName: z.string().trim().min(1, 'Required'),
  email: z.email('Enter a valid work email'),
  password: z.string().min(8, 'Use at least 8 characters'),
  terms: z.literal(true, { error: 'Please accept the terms to continue' }),
});

export const workspaceSchema = z.object({
  name: z.string().trim().min(2, 'Enter your business name'),
  slug: z
    .string()
    .trim()
    .min(3, 'At least 3 characters')
    .regex(/^[a-z0-9-]+$/, 'Lowercase letters, numbers and dashes only'),
  industry: z.string(),
  timeZone: z.string(),
  teamSize: z.string(),
});

export const emailSchema = z.object({ email: z.email('Enter a valid email address') });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type WorkspaceValues = z.infer<typeof workspaceSchema>;

/** 0–4: length, mixed case, digit, symbol */
export const passwordScore = (v: string) =>
  [v.length >= 8, /[a-z]/.test(v) && /[A-Z]/.test(v), /\d/.test(v), /[^A-Za-z0-9]/.test(v)].filter(Boolean).length;
