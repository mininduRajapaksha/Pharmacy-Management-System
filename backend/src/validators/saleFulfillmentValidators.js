import { z } from "zod";

const moneySchema = z
  .union([z.string(), z.number()])
  .transform(String)
  .refine(
    (value) =>
      /^(?:0|[1-9]\d{0,10})(?:\.\d{1,2})?$/.test(value) &&
      Number(value) > 0,
    "Amount must be greater than zero with at most two decimal places."
  );

export const createSalePaymentSchema = z
  .object({
    paymentMethod: z.enum(["CASH", "CARD", "OTHER"]),
    amount: moneySchema,
    reference: z.string().trim().max(120).nullable().optional(),
  })
  .strict();
