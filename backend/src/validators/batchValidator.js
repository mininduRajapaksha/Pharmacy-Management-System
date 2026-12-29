import { z } from "zod";

const decimalSchema = (scale, label) =>
  z
    .union([z.string(), z.number().finite()])
    .transform((value) => String(value).trim())
    .pipe(
      z
        .string()
        .regex(
          new RegExp(`^(?:0|[1-9]\\d{0,10})(?:\\.\\d{1,${scale}})?$`),
          `${label} must be a non-negative number with at most ${scale} decimal places`
        )
    );

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Date must be a valid calendar date");

const batchNumberSchema = z
  .string()
  .trim()
  .min(1, "Batch number is required")
  .max(80, "Batch number cannot exceed 80 characters");

const manufacturedOnSchema = dateSchema;
const expiryDateSchema = dateSchema;
const purchasePriceSchema = decimalSchema(2, "Purchase price");
export const quantitySchema = decimalSchema(3, "Quantity");

export const createBatchSchema = z
  .object({
    medicineId: z
      .string()
      .regex(/^[1-9]\d*$/, "Medicine ID must be a positive integer"),
    batchNumber: batchNumberSchema,
    manufacturedOn: manufacturedOnSchema,
    expiryDate: expiryDateSchema,
    purchasePrice: purchasePriceSchema,
    quantity: quantitySchema,
  })
  .strict()
  .refine((batch) => batch.manufacturedOn < batch.expiryDate, {
    message: "Expiry date must be later than the manufacturing date",
    path: ["expiryDate"],
  });

export const updateBatchSchema = z
  .object({
    batchNumber: batchNumberSchema.optional(),
    manufacturedOn: manufacturedOnSchema.optional(),
    expiryDate: expiryDateSchema.optional(),
    purchasePrice: purchasePriceSchema.optional(),
    quantity: quantitySchema.optional(),
  })
  .strict()
  .refine((batch) => Object.keys(batch).length > 0, {
    message: "At least one batch field must be provided",
  })
  .refine(
    (batch) =>
      !batch.manufacturedOn ||
      !batch.expiryDate ||
      batch.manufacturedOn < batch.expiryDate,
    {
      message: "Expiry date must be later than the manufacturing date",
      path: ["expiryDate"],
    }
  );

export const batchIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, "Batch ID must be a positive integer");

const positiveIntegerQuerySchema = (defaultValue, maximum) =>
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

export const listBatchesQuerySchema = z
  .object({
    medicineId: z
      .string()
      .regex(/^[1-9]\d*$/, "Medicine ID must be a positive integer")
      .optional(),
    search: z.string().trim().max(120, "Search cannot exceed 120 characters").optional(),
    page: positiveIntegerQuerySchema(1, Number.MAX_SAFE_INTEGER),
    limit: positiveIntegerQuerySchema(20, 100),
  })
  .strict();
