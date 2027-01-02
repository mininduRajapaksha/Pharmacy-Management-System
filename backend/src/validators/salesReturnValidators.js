import { z } from "zod";

const idSchema = z
  .string()
  .regex(/^[1-9]\d{0,19}$/, "ID must be a positive integer.")
  .refine((value) => BigInt(value) <= 18446744073709551615n, {
    message: "ID is outside the supported range.",
  });

const quantitySchema = z
  .union([z.string(), z.number()])
  .transform(String)
  .refine(
    (value) =>
      /^(?:0|[1-9]\d{0,10})(?:\.\d{1,3})?$/.test(value) &&
      Number(value) > 0,
    "Quantity must be greater than zero with at most three decimal places."
  );

const returnItemSchema = z
  .object({
    allocationId: idSchema,
    quantity: quantitySchema,
    disposition: z.enum(["RESTOCK", "QUARANTINE", "DAMAGE", "EXPIRED"]),
  })
  .strict();

export const createSalesReturnSchema = z
  .object({
    reason: z.string().trim().min(1).max(500),
    items: z
      .array(returnItemSchema)
      .min(1)
      .max(100)
      .refine(
        (items) =>
          new Set(items.map((item) => item.allocationId)).size === items.length,
        "Each batch allocation can appear only once in a return."
      ),
  })
  .strict();

export const processSalesReturnSchema = z
  .object({
    status: z.enum(["APPROVED", "REJECTED"]),
    paymentMethod: z.enum(["CASH", "CARD", "OTHER"]).optional(),
    reference: z.string().trim().max(120).nullable().optional(),
  })
  .strict()
  .refine(
    (value) => value.status !== "APPROVED" || Boolean(value.paymentMethod),
    {
      path: ["paymentMethod"],
      message: "paymentMethod is required when approving a return.",
    }
  );

export const salesReturnListQuerySchema = z
  .object({
    search: z.string().trim().max(160).optional().default(""),
    status: z.enum(["PENDING", "APPROVED", "REJECTED", "COMPLETED"]).optional(),
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();
