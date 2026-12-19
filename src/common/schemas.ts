import { z } from 'zod';

export const googleAuthSchema = z.object({
  code: z.string().min(1),
  redirectUri: z.string().min(1).optional().default('postmessage'),
});

export const recordSchema = z.object({
  data: z.record(z.string(), z.any()),
});

export const accountSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  type: z.enum(['asset', 'liability', 'equity', 'revenue', 'expense']),
  normal: z.enum(['debit', 'credit']),
  subgroup: z.string().min(1),
});

export const contactSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  type: z.enum(['customer', 'supplier']),
  phone: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('')),
  address: z.string().optional().nullable(),
  company: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});
