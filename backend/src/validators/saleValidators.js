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

const moneySchema = z
  .union([z.string(), z.number()])
  .transform(String)
  .refine(
    (value) =>
      /^(?:0|[1-9]\d{0,10})(?:\.\d{1,2})?$/.test(value),
    "Amount must be non-negative with at most two decimal places."
  );

export const createSaleSchema = z
  .object({
    customerId: idSchema.nullable().optional(),
    prescriptionId: idSchema.nullable().optional(),
    discountAmount: moneySchema.optional().default("0"),
    items: z
      .array(
        z
          .object({
            medicineId: idSchema,
            quantity: quantitySchema,
          })
          .strict()
      )
      .min(1)
      .max(100)
      .refine(
        (items) =>
          new Set(items.map((item) => item.medicineId)).size === items.length,
        "Each medicine can appear only once in a sale."
      ),
  })
  .strict()
  .refine(
    (sale) => !sale.prescriptionId || Boolean(sale.customerId),
    {
      path: ["customerId"],
      message: "A prescription sale must be linked to a customer.",
    }
  );
