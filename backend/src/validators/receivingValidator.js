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

const receivedQuantitySchema = decimalString(3, "Received quantity").refine(
  (value) => !/^0(?:\.0+)?$/.test(value),
  "Received quantity must be greater than zero"
);
const damagedQuantitySchema = decimalString(3, "Damaged quantity").default("0");

export const createGoodsReceiptSchema = z
  .object({
    purchaseOrderId: z
      .string()
      .regex(/^[1-9]\d*$/, "Purchase-order ID must be a positive integer"),
    supplierDeliveryNumber: z.string().trim().min(1).max(80).optional().nullable(),
    notes: z.string().trim().max(5000).optional().nullable(),
    receivedAt: dateSchema.optional(),
    items: z
      .array(
        z
          .object({
            purchaseOrderItemId: z
              .string()
              .regex(/^[1-9]\d*$/, "Purchase-order item ID must be a positive integer"),
            batchNumber: z.string().trim().min(1).max(80),
            manufacturedOn: dateSchema,
            expiryDate: dateSchema,
            receivedQuantity: receivedQuantitySchema,
            damagedQuantity: damagedQuantitySchema,
            actualUnitCost: decimalString(2, "Actual unit cost").optional(),
          })
          .strict()
          .refine((item) => item.manufacturedOn < item.expiryDate, {
            message: "Expiry date must be later than manufacturing date",
            path: ["expiryDate"],
          })
          .refine(
            (item) =>
              Number(item.damagedQuantity) <= Number(item.receivedQuantity),
            {
              message: "Damaged quantity cannot exceed received quantity",
              path: ["damagedQuantity"],
            }
          )
      )
      .min(1, "At least one received item is required")
      .max(100, "A receipt cannot contain more than 100 items"),
  })
  .strict()
  .refine(
    ({ items }) => {
      const keys = items.map(
        ({ purchaseOrderItemId, batchNumber }) =>
          `${purchaseOrderItemId}:${batchNumber.toLocaleLowerCase()}`
      );
      return new Set(keys).size === keys.length;
    },
    {
      message: "A purchase-order item and batch may appear only once per receipt",
      path: ["items"],
    }
  );

export const goodsReceiptIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, "Receipt ID must be a positive integer");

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

export const goodsReceiptListQuerySchema = z
  .object({
    purchaseOrderId: z.string().regex(/^[1-9]\d*$/).optional(),
    status: z.enum(["DRAFT", "POSTED", "CANCELLED"]).optional(),
    page: positiveIntegerQuery(1, Number.MAX_SAFE_INTEGER),
    limit: positiveIntegerQuery(20, 100),
  })
  .strict();
