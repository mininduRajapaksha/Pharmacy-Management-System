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

export const medicineCreateSchema = z.object({
  name: z.string().trim().min(1).max(150),
  genericName: z.string().trim().max(150).optional().nullable(),
  code: z.string().trim().min(1).max(50),
  manufacturer: z.string().trim().max(150).optional().nullable(),
  description: z.string().max(5000).optional().nullable(),
  sellingPrice: z.coerce.number().nonnegative(),
  reorderLevel: z.coerce.number().int().nonnegative().default(10),
  requiresPrescription: z.boolean().default(false),
  isActive: z.boolean().default(true),
  categoryId: z.coerce.number().int().positive(),
});

export const medicineUpdateSchema = medicineCreateSchema.partial();

export const settingsSchema = z.object({
  pharmacyName: z.string().trim().min(1).max(150),
  legalName: z.string().trim().max(150).optional().nullable(),
  registrationNumber: z.string().trim().max(100).optional().nullable(),
  address: z.string().max(5000).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z.string().trim().email().max(191).optional().nullable(),
  taxNumber: z.string().trim().max(100).optional().nullable(),
  currency: z.string().trim().length(3).default('USD'),
  receiptHeader: z.string().max(5000).optional().nullable(),
  receiptFooter: z.string().max(5000).optional().nullable(),
  receiptShowLogo: z.boolean().default(true),
  invoicePrefix: z.string().trim().min(1).max(20).default('INV-'),
  taxRate: z.coerce.number().min(0).max(100).default(0),
});

export const settingsUpdateSchema = settingsSchema.partial();

export function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const error = new Error(result.error.issues.map((issue) => issue.message).join(', '));
    error.status = 400;
    throw error;
  }
  return result.data;
}
