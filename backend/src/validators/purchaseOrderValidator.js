import { z } from "zod";

const decimalString = (scale, label) =>
  z
    .union([z.string(), z.number().finite()])
    .transform((value) => String(value).trim())
    .pipe(
      z
        .string()
        .regex(
          new RegExp(`^(?:0|[1-9]\\d{0,10})(?:\\.\\d{1,${scale}})?$`),
          `${label} must be non-negative with at most ${scale} decimal places`
        )
    );

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Date must be a valid calendar date");

const positiveQuantity = decimalString(3, "Quantity").refine(
  (value) => !/^0(?:\.0+)?$/.test(value),
  "Quantity must be greater than zero"
);
const unitCostSchema = decimalString(2, "Unit cost").refine(
  (value) => !/^0(?:\.0+)?$/.test(value),
  "Unit cost must be greater than zero"
);
const taxRateSchema = decimalString(4, "Tax rate").refine(
  (value) => Number(value) <= 100,
  "Tax rate cannot exceed 100 percent"
);

const purchaseOrderFields = {
  supplierId: z.string().regex(/^[1-9]\d*$/, "Supplier ID must be a positive integer"),
  orderDate: dateSchema,
  expectedDate: dateSchema.nullable().optional(),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Currency must be a three-letter code")
    .default("LKR"),
  notes: z.string().trim().max(5000).nullable().optional(),
  items: z
    .array(
      z
        .object({
          medicineId: z.string().regex(/^[1-9]\d*$/, "Medicine ID must be a positive integer"),
          orderedQuantity: positiveQuantity,
          unitCost: unitCostSchema,
          taxRate: taxRateSchema.default("0"),
        })
        .strict()
    )
    .min(1, "At least one purchase-order item is required")
    .max(100, "A purchase order cannot contain more than 100 items"),
};

export const createPurchaseOrderSchema = z
  .object(purchaseOrderFields)
  .strict()
  .refine(
    ({ expectedDate, orderDate }) =>
      !expectedDate || expectedDate >= orderDate,
    {
      message: "Expected date cannot be before the order date",
      path: ["expectedDate"],
    }
  );

export const updatePurchaseOrderSchema = createPurchaseOrderSchema;

export const purchaseOrderIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, "Purchase order ID must be a positive integer");

export const purchaseOrderActionSchema = z
  .object({
    note: z.string().trim().min(1).max(500).optional(),
  })
  .strict();

export const purchaseOrderListQuerySchema = z
  .object({
    supplierId: z.string().regex(/^[1-9]\d*$/).optional(),
    status: z
      .enum(["DRAFT", "PENDING", "APPROVED", "RECEIVED", "CANCELLED"])
      .optional(),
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
