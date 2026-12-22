import { z } from "zod";

const idSchema = z
  .string()
  .regex(/^[1-9]\d{0,19}$/, "ID must be a positive integer.")
  .refine((value) => BigInt(value) <= 18446744073709551615n, {
    message: "ID is outside the supported range.",
  });

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Enter a valid calendar date.");

const quantitySchema = z
  .union([z.string(), z.number()])
  .transform(String)
  .refine(
    (value) =>
      /^(?:0|[1-9]\d{0,10})(?:\.\d{1,3})?$/.test(value) &&
      Number(value) > 0,
    "Quantity must be greater than zero with at most three decimal places."
  );

const prescriptionItemSchema = z
  .object({
    medicineId: idSchema,
    prescribedQuantity: quantitySchema,
    dosageInstructions: z.string().trim().min(1).max(500),
    durationDays: z.number().int().min(1).max(65535).nullable().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
  })
  .strict();

const itemsSchema = z
  .array(prescriptionItemSchema)
  .min(1)
  .max(100)
  .refine(
    (items) =>
      new Set(items.map((item) => item.medicineId)).size === items.length,
    "Each medicine can appear only once in a prescription."
  );

const prescriptionFields = {
  customerId: idSchema,
  referenceNumber: z.string().trim().min(1).max(48).transform((value) => value.toUpperCase()),
  prescribedOn: isoDateSchema,
  expiresOn: isoDateSchema.nullable().optional(),
  prescriberName: z.string().trim().min(1).max(160),
  prescriberRegistration: z.string().trim().max(80).nullable().optional(),
  items: itemsSchema,
};

export const createPrescriptionSchema = z
  .object(prescriptionFields)
  .strict()
  .refine(
    (prescription) =>
      !prescription.expiresOn ||
      prescription.expiresOn >= prescription.prescribedOn,
    {
      path: ["expiresOn"],
      message: "Expiry date cannot be before the prescription date.",
    }
  );

export const updatePrescriptionSchema = z
  .object({
    referenceNumber: prescriptionFields.referenceNumber.optional(),
    customerId: prescriptionFields.customerId.optional(),
    prescribedOn: prescriptionFields.prescribedOn.optional(),
    expiresOn: prescriptionFields.expiresOn,
    prescriberName: prescriptionFields.prescriberName.optional(),
    prescriberRegistration: prescriptionFields.prescriberRegistration,
    items: itemsSchema.optional(),
  })
  .strict()
  .refine((prescription) => Object.keys(prescription).length > 0, {
    message: "At least one prescription field must be provided.",
  });

export const prescriptionListQuerySchema = z
  .object({
    search: z.string().trim().max(160).optional().default(""),
    customerId: idSchema.optional(),
    status: z.enum(["PENDING", "VERIFIED", "REJECTED", "EXPIRED"]).optional(),
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const reviewPrescriptionSchema = z
  .object({
    status: z.enum(["VERIFIED", "REJECTED"]),
    verificationNotes: z.string().trim().max(2000).optional().default(""),
  })
  .strict();
