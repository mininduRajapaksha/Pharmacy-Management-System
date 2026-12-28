import { z } from 'zod';

export const employeeCreateSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(191),
  phone: z.string().trim().max(30).optional().nullable(),
  password: z.string().min(8).max(100).default('ChangeMe123!'),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'PHARMACIST', 'CASHIER', 'PHARMACY_MANAGER']).default('CASHIER'),
  status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
});

export const employeeUpdateSchema = employeeCreateSchema.partial().extend({
  password: z.string().min(8).max(100).optional(),
});

export function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const error = new Error(result.error.issues.map((issue) => issue.message).join(', '));
    error.status = 400;
    throw error;
  }
  return result.data;
}
