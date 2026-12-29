import { z } from "zod";

const decimalLevel = z
  .union([z.string(), z.number().finite()])
  .transform((value) => String(value).trim())
  .pipe(
    z
      .string()
      .regex(
        /^(?:0|[1-9]\d{0,10})(?:\.\d{1,3})?$/,
        "Minimum stock level must be non-negative with at most 3 decimal places"
      )
  );

export const minimumStockLevelSchema = z
  .object({ minimumStockLevel: decimalLevel })
  .strict();

export const inventoryAlertIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, "Alert ID must be a positive integer");

export const medicineIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, "Medicine ID must be a positive integer");

const positiveIntegerQuery = (defaultValue, maximum) =>
  z
    .string()
    .regex(/^\d+$/, "Must be a non-negative integer")
    .transform(Number)
    .refine(
      (value) => Number.isSafeInteger(value) && value <= maximum,
      `Must be no greater than ${maximum}`
    )
    .optional()
    .default(defaultValue);

export const scanAlertsQuerySchema = z
  .object({
    expiryWithinDays: positiveIntegerQuery(30, 365),
  })
  .strict();

export const inventoryAlertListQuerySchema = z
  .object({
    alertType: z.enum(["LOW_STOCK", "APPROACHING_EXPIRY"]).optional(),
    status: z.enum(["OPEN", "ACKNOWLEDGED", "RESOLVED"]).optional(),
    medicineId: z.string().regex(/^[1-9]\d*$/).optional(),
    page: z
      .string()
      .regex(/^[1-9]\d*$/)
      .transform(Number)
      .refine(Number.isSafeInteger)
      .optional()
      .default(1),
    limit: z
      .string()
      .regex(/^[1-9]\d*$/)
      .transform(Number)
      .refine((value) => Number.isSafeInteger(value) && value <= 100)
      .optional()
      .default(20),
  })
  .strict();
