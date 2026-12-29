import { z } from "zod";

const optionalText = (maximum) =>
  z.string().trim().min(1).max(maximum).optional().nullable();

const positiveIntegerQuery = (defaultValue, maximum) =>
  z
    .string()
    .regex(/^[1-9]\d*$/, "Must be a positive integer")
    .transform(Number)
    .refine(
      (value) => Number.isSafeInteger(value) && value <= maximum,
      `Must be no greater than ${maximum}`
    )
    .optional()
    .default(defaultValue);

export const createSupplierSchema = z
  .object({
    supplierCode: z.string().trim().min(1).max(40),
    name: z.string().trim().min(1).max(160),
    contactName: optionalText(160),
    phone: optionalText(32),
    email: z.string().trim().email().max(254).optional().nullable(),
    address: optionalText(500),
    registrationNumber: optionalText(80),
  })
  .strict();

export const updateSupplierSchema = z
  .object({
    supplierCode: z.string().trim().min(1).max(40).optional(),
    name: z.string().trim().min(1).max(160).optional(),
    contactName: optionalText(160),
    phone: optionalText(32),
    email: z.string().trim().email().max(254).optional().nullable(),
    address: optionalText(500),
    registrationNumber: optionalText(80),
  })
  .strict()
  .refine((supplier) => Object.keys(supplier).length > 0, {
    message: "At least one supplier field must be provided",
  });

export const supplierStatusSchema = z
  .object({
    status: z.enum(["ACTIVE", "INACTIVE"]),
  })
  .strict();

export const supplierIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, "Supplier ID must be a positive integer");

export const supplierListQuerySchema = z
  .object({
    search: z.string().trim().max(120).optional(),
    status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
    page: positiveIntegerQuery(1, Number.MAX_SAFE_INTEGER),
    limit: positiveIntegerQuery(20, 100),
  })
  .strict();

export const supplierHistoryQuerySchema = z
  .object({
    page: positiveIntegerQuery(1, Number.MAX_SAFE_INTEGER),
    limit: positiveIntegerQuery(20, 100),
  })
  .strict();