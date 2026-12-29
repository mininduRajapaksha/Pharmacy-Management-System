import { z } from "zod";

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

const searchSchema = z
  .string()
  .trim()
  .max(120, "Search cannot exceed 120 characters")
  .optional();

export const inventoryQuerySchema = z
  .object({
    search: searchSchema,
    medicineId: z.string().regex(/^[1-9]\d*$/).optional(),
    availability: z.enum(["in_stock", "out_of_stock", "low_stock"]).optional(),
    page: positiveIntegerQuery(1, Number.MAX_SAFE_INTEGER),
    limit: positiveIntegerQuery(20, 100),
  })
  .strict();

export const inventoryBatchQuerySchema = z
  .object({
    search: searchSchema,
    medicineId: z.string().regex(/^[1-9]\d*$/).optional(),
    availability: z.enum(["in_stock", "out_of_stock"]).optional(),
    page: positiveIntegerQuery(1, Number.MAX_SAFE_INTEGER),
    limit: positiveIntegerQuery(20, 100),
  })
  .strict();

export const inventoryIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, "ID must be a positive integer");
