import { z } from "zod";

import { quantitySchema } from "./batchValidator.js";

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

export const createStockAdjustmentSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(3, "Reason must contain at least 3 characters")
      .max(500, "Reason cannot exceed 500 characters"),
    items: z
      .array(
        z
          .object({
            batchId: z.string().regex(/^[1-9]\d*$/, "Batch ID must be a positive integer"),
            stockBucket: z.enum(["SALEABLE", "QUARANTINED"]),
            countedQuantity: quantitySchema,
          })
          .strict()
      )
      .min(1, "At least one batch adjustment is required")
      .max(100, "An adjustment cannot contain more than 100 items"),
  })
  .strict()
  .refine(
    ({ items }) => {
      const keys = items.map(({ batchId, stockBucket }) => `${batchId}:${stockBucket}`);
      return new Set(keys).size === keys.length;
    },
    {
      message: "A batch and stock bucket can appear only once in an adjustment",
      path: ["items"],
    }
  );

export const stockMovementsQuerySchema = z
  .object({
    batchId: z.string().regex(/^[1-9]\d*$/).optional(),
    medicineId: z.string().regex(/^[1-9]\d*$/).optional(),
    movementType: z.enum(["SALE", "RECEIPT", "RETURN", "ADJUSTMENT"]).optional(),
    page: positiveIntegerQuery(1, Number.MAX_SAFE_INTEGER),
    limit: positiveIntegerQuery(20, 100),
  })
  .strict();

export const stockAdjustmentIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, "Adjustment ID must be a positive integer");
