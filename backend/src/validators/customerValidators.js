import { z } from "zod";

const contactNumberSchema = z
  .string()
  .trim()
  .min(9)
  .max(15)
  .regex(/^[0-9+\-\s]+$/, "Enter a valid contact number.");

const optionalEmailSchema = z
  .union([z.string().trim().max(254).email(), z.literal("")])
  .nullable()
  .optional();

const optionalText = (maxLength) =>
  z.string().trim().max(maxLength).nullable().optional();

const customerFields = {
  name: z.string().trim().min(1).max(160),
  contactNumber: contactNumberSchema,
  email: optionalEmailSchema,
  address: optionalText(500),
  notes: optionalText(2000),
};

export const createCustomerSchema = z.object({
  name: customerFields.name,
  contactNumber: customerFields.contactNumber,
  email: customerFields.email,
  address: customerFields.address,
  notes: customerFields.notes,
}).strict();

export const updateCustomerSchema = z
  .object(customerFields)
  .partial()
  .strict()
  .refine((customer) => Object.keys(customer).length > 0, {
    message: "At least one customer field must be provided.",
  });

export const customerStatusSchema = z
  .object({
    status: z.enum(["ACTIVE", "INACTIVE"]),
  })
  .strict();

export const customerListQuerySchema = z
  .object({
    search: z.string().trim().max(160).optional().default(""),
    status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const purchaseHistoryQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();
