import { z } from "zod";

const positiveInteger = z
  .string()
  .regex(/^[1-9]\d*$/, "Must be a positive integer")
  .transform(Number)
  .refine(Number.isSafeInteger, "Must be a safe integer");

const paginationSchema = z.object({
  page: positiveInteger.refine((value) => value <= Number.MAX_SAFE_INTEGER)
    .optional()
    .default(1),
  limit: positiveInteger.refine((value) => value <= 100, "Limit cannot exceed 100")
    .optional()
    .default(20),
});

export const approachingExpiryQuerySchema = z
  .object({
    days: positiveInteger.refine((value) => value <= 3650, "Days cannot exceed 3650")
      .optional(),
    page: paginationSchema.shape.page,
    limit: paginationSchema.shape.limit,
  })
  .strict();

export const expiryRecordsQuerySchema = paginationSchema.strict();

export const expiryBatchIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, "Batch ID must be a positive integer");

export const removeExpiredBatchSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(3, "Removal reason must contain at least 3 characters")
      .max(450, "Removal reason cannot exceed 450 characters"),
  })
  .strict();
