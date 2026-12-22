import { randomUUID } from "node:crypto";
import { Router } from "express";

import { createSaleSchema } from "../validators/saleValidators.js";

const MAX_UNSIGNED_BIGINT = 18446744073709551615n;
const ID_PATTERN = /^[1-9]\d{0,19}$/;

function parseId(value) {
  if (!ID_PATTERN.test(value)) return null;
  const id = BigInt(value);
  return id <= MAX_UNSIGNED_BIGINT ? id : null;
}

function getActorId(req) {
  if (!req.user?.id || !ID_PATTERN.test(String(req.user.id))) return null;
  const id = BigInt(req.user.id);
  return id <= MAX_UNSIGNED_BIGINT ? id : null;
}

function requireActor(req, res, next) {
  if (getActorId(req) === null) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required to create or view sales.",
    });
  }
  return next();
}

function sendValidationError(res, error) {
  return res.status(400).json({
    success: false,
    message: "Validation failed.",
    errors: error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  });
}

function parseMoneyToCents(value) {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
}

function parseQuantityToMillis(value) {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, "0"));
}

function formatCents(cents) {
  const absolute = cents < 0n ? -cents : cents;
  const whole = absolute / 100n;
  const fraction = String(absolute % 100n).padStart(2, "0");
  return `${cents < 0n ? "-" : ""}${whole}.${fraction}`;
}

function formatMillis(millis) {
  const whole = millis / 1000n;
  const fraction = String(millis % 1000n).padStart(3, "0");
  return `${whole}.${fraction}`;
}

const MAX_SALE_TOTAL_CENTS = 9999999999999n;

function serializeSale(sale) {
  return {
    id: sale.id.toString(),
    transactionNumber: sale.saleNumber,
    invoiceId: sale.invoiceNumber,
    customerId: sale.customerId?.toString() ?? null,
    customerName: sale.customerNameSnapshot,
    cashierUserId: sale.cashierUserId.toString(),
    status: sale.status,
    soldAt: sale.soldAt.toISOString(),
    currency: sale.currency,
    subtotal: sale.subtotal.toString(),
    discountAmount: sale.discountAmount.toString(),
    taxAmount: sale.taxAmount.toString(),
    totalAmount: sale.totalAmount.toString(),
    items: (sale.items || []).map((item) => ({
      id: item.id.toString(),
      medicineId: item.medicineId.toString(),
      prescriptionItemId: item.prescriptionItemId?.toString() ?? null,
      code: item.medicineCodeSnapshot,
      name: item.medicineNameSnapshot,
      quantity: item.quantity.toString(),
      unitPrice: item.unitPrice.toString(),
      discountAmount: item.discountAmount.toString(),
      taxAmount: item.taxAmount.toString(),
      lineTotal: item.lineTotal.toString(),
    })),
    payments: (sale.payments || []).map((payment) => ({
      id: payment.id.toString(),
      paymentMethod: payment.paymentMethod,
      amount: payment.amount.toString(),
      status: payment.status,
      reference: payment.reference,
      receivedAt: payment.receivedAt?.toISOString() ?? null,
    })),
  };
}

function buildSaleNumbers() {
  const year = new Date().getFullYear();
  const id = randomUUID().toUpperCase();
  return {
    saleNumber: `TXN-${year}-${id}`,
    invoiceNumber: `INV-${year}-${id}`,
  };
}

function getCreateSaleIncludes() {
  return {
    items: { orderBy: { lineNumber: "asc" } },
    payments: { orderBy: { createdAt: "asc" } },
  };
}

function getPrismaErrorStatus(error) {
  if (error?.code === "P2002") return 409;
  if (error?.code === "P2003" || error?.code === "P2025") return 400;
  return 500;
}

function sameIdempotentSale(existing, {
  cashierId,
  customerId,
  discountCents,
  items,
  prescriptionItemByMedicine,
}) {
  return (
    existing.cashierUserId === cashierId &&
    existing.customerId === customerId &&
    parseMoneyToCents(existing.discountAmount) === discountCents &&
    existing.items.length === items.length &&
    items.every((item) => {
      const saved = existing.items.find(
        (saleItem) => saleItem.medicineId === BigInt(item.medicineId)
      );
      return (
        saved &&
        saved.prescriptionItemId ===
          (prescriptionItemByMedicine?.get(item.medicineId) ?? null) &&
        parseQuantityToMillis(saved.quantity) ===
          parseQuantityToMillis(item.quantity)
      );
    })
  );
}

function validationResult(message) {
  return { validationError: message };
}

export function createSaleRouter(prisma) {
  const router = Router();
  router.use(requireActor);

  router.post("/", async (req, res, next) => {
    const parsedBody = createSaleSchema.safeParse(req.body);
    if (!parsedBody.success) return sendValidationError(res, parsedBody.error);

    const data = parsedBody.data;
    const cashierId = getActorId(req);
    const customerId = data.customerId ? BigInt(data.customerId) : null;
    const prescriptionId = data.prescriptionId ? BigInt(data.prescriptionId) : null;
    const discountCents = parseMoneyToCents(data.discountAmount);
    const idempotencyKey = req.get("idempotency-key")?.trim() || null;
    if (idempotencyKey && idempotencyKey.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Idempotency-Key must be 100 characters or fewer.",
      });
    }

    let idempotentPrescriptionItemByMedicine = new Map();
    try {
      const result = await prisma.$transaction(async (tx) => {
        let customer = null;
        if (customerId !== null) {
          customer = await tx.customer.findUnique({
            where: { id: customerId },
            select: { id: true, name: true, status: true },
          });
          if (!customer || customer.status !== "ACTIVE") {
            return validationResult("Select an existing active customer.");
          }
        }

        let prescriptionItems = [];
        if (prescriptionId !== null) {
          const prescription = await tx.prescription.findFirst({
            where: {
              id: prescriptionId,
              customerId,
              status: { not: "REJECTED" },
            },
            include: { items: { select: { id: true, medicineId: true } } },
          });
          if (!prescription) {
            return validationResult(
              "The prescription must belong to the selected customer and cannot be rejected."
            );
          }
          prescriptionItems = prescription.items;
        }

        const medicineIds = data.items.map((item) => BigInt(item.medicineId));
        const medicines = await tx.medicine.findMany({
          where: { id: { in: medicineIds }, isActive: true },
          select: {
            id: true,
            code: true,
            name: true,
            sellingPrice: true,
            isActive: true,
          },
        });
        if (medicines.length !== medicineIds.length) {
          return validationResult("Every sale item must reference an active medicine.");
        }

        const medicineById = new Map(
          medicines.map((medicine) => [medicine.id.toString(), medicine])
        );
        const prescriptionItemByMedicine = new Map(
          prescriptionItems.map((item) => [item.medicineId.toString(), item.id])
        );
        idempotentPrescriptionItemByMedicine = prescriptionItemByMedicine;
        if (
          prescriptionId !== null &&
          !data.items.some((item) =>
            prescriptionItemByMedicine.has(item.medicineId)
          )
        ) {
          return validationResult(
            "At least one sale item must match the linked prescription."
          );
        }

        if (idempotencyKey) {
          const existing = await tx.sale.findUnique({
            where: { idempotencyKey },
            include: getCreateSaleIncludes(),
          });
          if (existing) {
            if (
              !sameIdempotentSale(existing, {
                cashierId,
                customerId,
                discountCents,
                items: data.items,
                prescriptionItemByMedicine,
              })
            ) {
              return validationResult(
                "This Idempotency-Key was already used for a different sale request."
              );
            }
            return { record: existing, replayed: true };
          }
        }

        const lines = data.items.map((item, index) => {
          const medicine = medicineById.get(item.medicineId);
          const quantityMillis = parseQuantityToMillis(item.quantity);
          const unitPriceCents = parseMoneyToCents(medicine.sellingPrice);
          const grossLineCents =
            (unitPriceCents * quantityMillis + 500n) / 1000n;
          return {
            lineNumber: index + 1,
            medicine,
            medicineId: medicine.id,
            prescriptionItemId:
              prescriptionItemByMedicine.get(item.medicineId) ?? null,
            quantityMillis,
            unitPriceCents,
            grossLineCents,
          };
        });
        const subtotalCents = lines.reduce(
          (sum, line) => sum + line.grossLineCents,
          0n
        );
        if (subtotalCents > MAX_SALE_TOTAL_CENTS) {
          return validationResult("Sale subtotal exceeds the supported amount.");
        }
        if (discountCents > subtotalCents) {
          return validationResult("Discount cannot exceed the sale subtotal.");
        }

        let allocatedDiscount = 0n;
        const itemsToCreate = lines.map((line, index) => {
          const discount =
            index === lines.length - 1
              ? discountCents - allocatedDiscount
              : subtotalCents === 0n
                ? 0n
                : (discountCents * line.grossLineCents) / subtotalCents;
          allocatedDiscount += discount;
          return {
            lineNumber: line.lineNumber,
            medicineId: line.medicineId,
            prescriptionItemId: line.prescriptionItemId,
            medicineCodeSnapshot: line.medicine.code,
            medicineNameSnapshot: line.medicine.name,
            quantity: formatMillis(line.quantityMillis),
            unitPrice: formatCents(line.unitPriceCents),
            discountAmount: formatCents(discount),
            taxAmount: "0.00",
            lineTotal: formatCents(line.grossLineCents - discount),
          };
        });

        const identifiers = buildSaleNumbers();
        const sale = await tx.sale.create({
          data: {
            ...identifiers,
            customerId,
            customerNameSnapshot: customer?.name ?? null,
            cashierUserId: cashierId,
            status: "DRAFT",
            currency: "LKR",
            subtotal: formatCents(subtotalCents),
            discountAmount: formatCents(discountCents),
            taxAmount: "0.00",
            totalAmount: formatCents(subtotalCents - discountCents),
            idempotencyKey,
            items: { create: itemsToCreate },
          },
          include: getCreateSaleIncludes(),
        });
        return { record: sale, replayed: false };
      });

      if (result.validationError) {
        const conflict = result.validationError.startsWith(
          "This Idempotency-Key"
        );
        return res.status(conflict ? 409 : 400).json({
          success: false,
          message: result.validationError,
        });
      }
      return res.status(result.replayed ? 200 : 201).json({
        success: true,
        message: result.replayed
          ? "Existing sale returned for this Idempotency-Key."
          : "Sale transaction created successfully.",
        data: serializeSale(result.record),
      });
    } catch (error) {
      if (error?.code === "P2002" && idempotencyKey) {
        try {
          const existing = await prisma.sale.findUnique({
            where: { idempotencyKey },
            include: getCreateSaleIncludes(),
          });
          if (
            existing &&
            sameIdempotentSale(existing, {
              cashierId,
              customerId,
              discountCents,
              items: data.items,
              prescriptionItemByMedicine:
                idempotentPrescriptionItemByMedicine,
            })
          ) {
            return res.status(200).json({
              success: true,
              message: "Existing sale returned for this Idempotency-Key.",
              data: serializeSale(existing),
            });
          }
        } catch (lookupError) {
          return next(lookupError);
        }
      }

      const statusCode = getPrismaErrorStatus(error);
      if (statusCode !== 500) {
        return res.status(statusCode).json({
          success: false,
          message:
            statusCode === 409
              ? "A sale transaction number or idempotency key already exists."
              : "The sale references a record that does not exist.",
        });
      }
      return next(error);
    }
  });

  router.get("/:saleId", async (req, res, next) => {
    const saleId = parseId(req.params.saleId);
    if (saleId === null) {
      return res.status(400).json({
        success: false,
        message: "Sale ID must be a positive integer.",
      });
    }
    try {
      const sale = await prisma.sale.findUnique({
        where: { id: saleId },
        include: getCreateSaleIncludes(),
      });
      if (!sale) {
        return res.status(404).json({
          success: false,
          message: "Sale not found.",
        });
      }
      return res.status(200).json({
        success: true,
        data: serializeSale(sale),
      });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
