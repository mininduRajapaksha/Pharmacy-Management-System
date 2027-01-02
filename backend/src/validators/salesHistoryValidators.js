import { z } from "zod";

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Enter a valid calendar date.");

export const salesHistoryQuerySchema = z
  .object({
    search: z.string().trim().max(160).optional().default(""),
    status: z.enum(["COMPLETED", "REFUNDED", "PARTIALLY_REFUNDED"]).optional(),
    customerId: z
      .string()
      .regex(/^[1-9]\d{0,19}$/)
      .optional(),
    fromDate: isoDateSchema.optional(),
    toDate: isoDateSchema.optional(),
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict()
  .refine(
    (query) => !query.fromDate || !query.toDate || query.fromDate <= query.toDate,
    {
      path: ["toDate"],
      message: "toDate cannot be before fromDate.",
    }
  );
