import { randomUUID } from "node:crypto";
import { Router } from "express";

import {
  createSalesReturnSchema,
  processSalesReturnSchema,
  salesReturnListQuerySchema,
} from "../validators/salesReturnValidators.js";

const MAX_UNSIGNED_BIGINT = 18446744073709551615n;
const ID_PATTERN = /^[1-9]\d{0,19}$/;
const HISTORY_STATUSES = ["COMPLETED", "REFUNDED", "PARTIALLY_REFUNDED"];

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
      message: "Authentication is required for sales return operations.",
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
  const absolute = millis < 0n ? -millis : millis;
  const whole = absolute / 1000n;
  const fraction = String(absolute % 1000n).padStart(3, "0");
  return `${millis < 0n ? "-" : ""}${whole}.${fraction}`;
}

function buildReturnNumber() {
  return `RET-${new Date().getFullYear()}-${randomUUID().toUpperCase()}`;
}

function serializeReturnItem(item) {
  return {
    id: item.id.toString(),
    allocationId: item.saleItemBatchAllocationId.toString(),
    quantity: item.quantity.toString(),
    disposition: item.disposition,
    refundAmount: item.refundAmount.toString(),
    medicineId: item.saleItemBatchAllocation?.saleItem?.medicineId?.toString() ?? null,
    medicineCode:
      item.saleItemBatchAllocation?.saleItem?.medicineCodeSnapshot ?? null,
    medicineName:
      item.saleItemBatchAllocation?.saleItem?.medicineNameSnapshot ?? null,
    batchId: item.saleItemBatchAllocation?.batchId?.toString() ?? null,
    batchNumber: item.saleItemBatchAllocation?.batch?.batchNumber ?? null,
  };
}

function serializeSalesReturn(record) {
  return {
    id: record.id.toString(),
    returnNumber: record.returnNumber,
    saleId: record.saleId.toString(),
    saleNumber: record.sale?.saleNumber ?? null,
    status: record.status,
    reason: record.reason,
    requestedByUserId: record.requestedByUserId.toString(),
    processedByUserId: record.processedByUserId?.toString() ?? null,
    requestedAt: record.requestedAt.toISOString(),
    processedAt: record.processedAt?.toISOString() ?? null,
    items: (record.items || []).map(serializeReturnItem),
    refunds: (record.refunds || []).map((refund) => ({
      id: refund.id.toString(),
      paymentMethod: refund.paymentMethod,
      amount: refund.amount.toString(),
      status: refund.status,
      reference: refund.reference,
      processedAt: refund.processedAt?.toISOString() ?? null,
    })),
  };
}

function returnInclude() {
  return {
    sale: { select: { saleNumber: true } },
    items: {
      include: {
        saleItemBatchAllocation: {
          include: {
            batch: { select: { batchNumber: true } },
            saleItem: {
              select: {
                medicineId: true,
                medicineCodeSnapshot: true,
                medicineNameSnapshot: true,
              },
            },
          },
        },
      },
      orderBy: { id: "asc" },
    },
    refunds: { orderBy: { createdAt: "asc" } },
  };
}

function refundAmountForQuantity(saleItem, quantityMillis) {
  const soldMillis = parseQuantityToMillis(saleItem.quantity);
  const lineTotalCents = parseMoneyToCents(saleItem.lineTotal);
  if (soldMillis === 0n) return 0n;
  return (lineTotalCents * quantityMillis + soldMillis / 2n) / soldMillis;
}

function calculateRefundAmount(items) {
  return items.reduce(
    (sum, item) => sum + parseMoneyToCents(item.refundAmount),
    0n
  );
}

export function createSalesReturnRouter(prisma) {
  const router = Router();
  router.use(requireActor);

  router.get("/returns", async (req, res, next) => {
    const parsedQuery = salesReturnListQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) return sendValidationError(res, parsedQuery.error);
    const { search, status, page, limit } = parsedQuery.data;
    const where = {
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { returnNumber: { contains: search } },
              { sale: { is: { saleNumber: { contains: search } } } },
              { sale: { is: { customerNameSnapshot: { contains: search } } } },
            ],
          }
        : {}),
    };
    try {
      const [records, total] = await Promise.all([
        prisma.salesReturn.findMany({
          where,
          include: returnInclude(),
          orderBy: [{ requestedAt: "desc" }, { id: "desc" }],
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.salesReturn.count({ where }),
      ]);
      return res.status(200).json({
        success: true,
        data: {
          returns: records.map(serializeSalesReturn),
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        },
      });
    } catch (error) {
      return next(error);
    }
  });

  router.get("/returns/:returnId", async (req, res, next) => {
    const returnId = parseId(req.params.returnId);
    if (returnId === null) {
      return res.status(400).json({
        success: false,
        message: "Return ID must be a positive integer.",
      });
    }
    try {
      const record = await prisma.salesReturn.findUnique({
        where: { id: returnId },
        include: returnInclude(),
      });
      if (!record) {
        return res.status(404).json({ success: false, message: "Return not found." });
      }
      return res.status(200).json({ success: true, data: serializeSalesReturn(record) });
    } catch (error) {
      return next(error);
    }
  });

  router.get("/:saleId/return-eligibility", async (req, res, next) => {
    const saleId = parseId(req.params.saleId);
    if (saleId === null) {
      return res.status(400).json({
        success: false,
        message: "Sale ID must be a positive integer.",
      });
    }
    try {
      const sale = await prisma.sale.findFirst({
        where: { id: saleId, status: { in: HISTORY_STATUSES } },
        include: {
          items: {
            orderBy: { lineNumber: "asc" },
            include: {
              batchAllocations: {
                include: {
                  batch: { select: { batchNumber: true, expiryDate: true } },
                  salesReturnItems: { select: { quantity: true } },
                },
                orderBy: { id: "asc" },
              },
            },
          },
        },
      });
      if (!sale) {
        return res.status(404).json({
          success: false,
          message: "Completed sale not found.",
        });
      }
      return res.status(200).json({
        success: true,
        data: {
          saleId: sale.id.toString(),
          saleNumber: sale.saleNumber,
          status: sale.status,
          items: sale.items.map((item) => ({
            saleItemId: item.id.toString(),
            medicineId: item.medicineId.toString(),
            code: item.medicineCodeSnapshot,
            name: item.medicineNameSnapshot,
            soldQuantity: item.quantity.toString(),
            allocations: item.batchAllocations.map((allocation) => {
              const returnedMillis = allocation.salesReturnItems.reduce(
                (sum, returned) =>
                  sum + parseQuantityToMillis(returned.quantity),
                0n
              );
              const allocationMillis = parseQuantityToMillis(allocation.quantity);
              return {
                allocationId: allocation.id.toString(),
                batchId: allocation.batchId.toString(),
                batchNumber: allocation.batch.batchNumber,
                expiryDate: allocation.batch.expiryDate.toISOString().slice(0, 10),
                soldQuantity: allocation.quantity.toString(),
                returnedQuantity: formatMillis(returnedMillis),
                availableReturnQuantity: formatMillis(
                  allocationMillis - returnedMillis
                ),
              };
            }),
          })),
        },
      });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/:saleId/returns", async (req, res, next) => {
    const saleId = parseId(req.params.saleId);
    if (saleId === null) {
      return res.status(400).json({
        success: false,
        message: "Sale ID must be a positive integer.",
      });
    }
    const parsedBody = createSalesReturnSchema.safeParse(req.body);
    if (!parsedBody.success) return sendValidationError(res, parsedBody.error);
    try {
      const result = await prisma.$transaction(async (tx) => {
        const sale = await tx.sale.findFirst({
          where: { id: saleId, status: { in: HISTORY_STATUSES } },
          include: {
            items: {
              include: {
                batchAllocations: {
                  include: { salesReturnItems: { select: { quantity: true } } },
                },
              },
            },
          },
        });
        if (!sale) return { notFound: true };

        const allocationById = new Map();
        for (const item of sale.items) {
          for (const allocation of item.batchAllocations) {
            allocationById.set(allocation.id.toString(), {
              allocation,
              saleItem: item,
            });
          }
        }
        const itemsToCreate = [];
        for (const requested of parsedBody.data.items) {
          const found = allocationById.get(requested.allocationId);
          if (!found) {
            return {
              validationError:
                "Every return allocation must belong to the selected completed sale.",
            };
          }
          const returnedMillis = found.allocation.salesReturnItems.reduce(
            (sum, returned) =>
              sum + parseQuantityToMillis(returned.quantity),
            0n
          );
          const requestedMillis = parseQuantityToMillis(requested.quantity);
          const allocationMillis = parseQuantityToMillis(found.allocation.quantity);
          if (requestedMillis > allocationMillis - returnedMillis) {
            return {
              validationError:
                "Return quantity exceeds the quantity still eligible for return.",
            };
          }
          itemsToCreate.push({
            saleItemBatchAllocationId: found.allocation.id,
            quantity: requested.quantity,
            disposition: requested.disposition,
            refundAmount: formatCents(
              refundAmountForQuantity(found.saleItem, requestedMillis)
            ),
          });
        }
        const record = await tx.salesReturn.create({
          data: {
            returnNumber: buildReturnNumber(),
            saleId,
            status: "PENDING",
            reason: parsedBody.data.reason,
            requestedByUserId: getActorId(req),
            items: { create: itemsToCreate },
          },
          include: returnInclude(),
        });
        return { record };
      });
      if (result.notFound) {
        return res.status(404).json({
          success: false,
          message: "Completed sale not found.",
        });
      }
      if (result.validationError) {
        return res.status(400).json({
          success: false,
          message: result.validationError,
        });
      }
      return res.status(201).json({
        success: true,
        message: "Sales return request created.",
        data: serializeSalesReturn(result.record),
      });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/returns/:returnId/process", async (req, res, next) => {
    const returnId = parseId(req.params.returnId);
    if (returnId === null) {
      return res.status(400).json({
        success: false,
        message: "Return ID must be a positive integer.",
      });
    }
    const parsedBody = processSalesReturnSchema.safeParse(req.body);
    if (!parsedBody.success) return sendValidationError(res, parsedBody.error);
    try {
      const result = await prisma.$transaction(async (tx) => {
        const record = await tx.salesReturn.findUnique({
          where: { id: returnId },
          include: {
            sale: {
              include: {
                payments: { where: { status: "COMPLETED" } },
                salesReturns: {
                  include: {
                    refunds: { where: { status: "COMPLETED" } },
                  },
                },
              },
            },
            items: {
              include: {
                saleItemBatchAllocation: {
                  include: {
                    batch: {
                      include: { batchStock: true },
                    },
                  },
                },
              },
            },
            refunds: { where: { status: "COMPLETED" } },
          },
        });
        if (!record) return { notFound: true };
        if (record.status !== "PENDING") {
          return { conflict: "Only pending return requests can be processed." };
        }

        if (parsedBody.data.status === "REJECTED") {
          const updated = await tx.salesReturn.update({
            where: { id: returnId },
            data: {
              status: "REJECTED",
              processedByUserId: getActorId(req),
              processedAt: new Date(),
            },
            include: returnInclude(),
          });
          return { record: updated, rejected: true };
        }

        const refundCents = calculateRefundAmount(record.items);
        const paidCents = record.sale.payments.reduce(
          (sum, payment) => sum + parseMoneyToCents(payment.amount),
          0n
        );
        const previouslyRefundedCents = record.sale.salesReturns
          .flatMap((salesReturn) => salesReturn.refunds)
          .reduce(
            (sum, refund) => sum + parseMoneyToCents(refund.amount),
            0n
          );
        if (refundCents > paidCents - previouslyRefundedCents) {
          return {
            validationError:
              "Refund amount exceeds the completed payment amount available for refund.",
          };
        }

        const processedAt = new Date();
        for (const item of record.items) {
          const quantityMillis = parseQuantityToMillis(item.quantity);
          const allocation = item.saleItemBatchAllocation;
          const batchStock = allocation.batch.batchStock;
          if (!batchStock) {
            return {
              validationError:
                "A returned batch has no stock record and cannot be processed.",
            };
          }
          if (item.disposition === "RESTOCK") {
            const before = parseQuantityToMillis(batchStock.quantitySaleable);
            const after = before + quantityMillis;
            await tx.batchStock.update({
              where: { batchId: allocation.batchId },
              data: {
                quantitySaleable: { increment: item.quantity },
                version: { increment: 1 },
              },
            });
            const returnItem = await tx.salesReturnItem.update({
              where: { id: item.id },
              data: {},
            });
            await tx.stockMovement.create({
              data: {
                batchId: allocation.batchId,
                movementType: "SALES_RETURN",
                stockBucket: "SALEABLE",
                quantityDelta: item.quantity,
                quantityBefore: formatMillis(before),
                quantityAfter: formatMillis(after),
                actorUserId: getActorId(req),
                salesReturnItemId: returnItem.id,
                note: `Sales return ${record.returnNumber} restocked`,
              },
            });
          } else if (
            item.disposition === "QUARANTINE" ||
            item.disposition === "DAMAGE" ||
            item.disposition === "EXPIRED"
          ) {
            const before = parseQuantityToMillis(batchStock.quantityQuarantined);
            const after = before + quantityMillis;
            await tx.batchStock.update({
              where: { batchId: allocation.batchId },
              data: {
                quantityQuarantined: { increment: item.quantity },
                version: { increment: 1 },
              },
            });
            const returnItem = await tx.salesReturnItem.update({
              where: { id: item.id },
              data: {},
            });
            await tx.stockMovement.create({
              data: {
                batchId: allocation.batchId,
                movementType: "SALES_RETURN",
                stockBucket: "QUARANTINED",
                quantityDelta: item.quantity,
                quantityBefore: formatMillis(before),
                quantityAfter: formatMillis(after),
                actorUserId: getActorId(req),
                salesReturnItemId: returnItem.id,
                note: `Sales return ${record.returnNumber} ${item.disposition.toLowerCase()} quarantined`,
              },
            });
          }
        }

        await tx.saleRefund.create({
          data: {
            salesReturnId: returnId,
            processedByUserId: getActorId(req),
            paymentMethod: parsedBody.data.paymentMethod,
            amount: formatCents(refundCents),
            status: "COMPLETED",
            reference: parsedBody.data.reference || null,
            processedAt,
          },
        });
        const totalSaleCents = parseMoneyToCents(record.sale.totalAmount);
        const refundedCents = previouslyRefundedCents + refundCents;
        await tx.salesReturn.update({
          where: { id: returnId },
          data: {
            status: "COMPLETED",
            processedByUserId: getActorId(req),
            processedAt,
          },
        });
        await tx.sale.update({
          where: { id: record.saleId },
          data: {
            status:
              refundedCents >= totalSaleCents
                ? "REFUNDED"
                : "PARTIALLY_REFUNDED",
          },
        });
        const updated = await tx.salesReturn.findUnique({
          where: { id: returnId },
          include: returnInclude(),
        });
        return { record: updated, rejected: false };
      });
      if (result.notFound) {
        return res.status(404).json({ success: false, message: "Return not found." });
      }
      if (result.conflict) {
        return res.status(409).json({ success: false, message: result.conflict });
      }
      if (result.validationError) {
        return res.status(400).json({
          success: false,
          message: result.validationError,
        });
      }
      return res.status(200).json({
        success: true,
        message: result.rejected
          ? "Sales return rejected."
          : "Sales return approved, refund recorded, and stock processed.",
        data: serializeSalesReturn(result.record),
      });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
