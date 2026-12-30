import { Router } from "express";

import { createSalePaymentSchema } from "../validators/saleFulfillmentValidators.js";
import { createSaleStockService } from "../services/saleStockService.js";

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
      message: "Authentication is required for sale fulfillment operations.",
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

function formatCents(cents) {
  const absolute = cents < 0n ? -cents : cents;
  const whole = absolute / 100n;
  const fraction = String(absolute % 100n).padStart(2, "0");
  return `${cents < 0n ? "-" : ""}${whole}.${fraction}`;
}

function serializeSaleItem(item) {
  return {
    id: item.id.toString(),
    medicineId: item.medicineId.toString(),
    code: item.medicineCodeSnapshot,
    name: item.medicineNameSnapshot,
    quantity: item.quantity.toString(),
    unitPrice: item.unitPrice.toString(),
    discountAmount: item.discountAmount.toString(),
    taxAmount: item.taxAmount.toString(),
    lineTotal: item.lineTotal.toString(),
  };
}

function serializePayment(payment) {
  return {
    id: payment.id.toString(),
    paymentMethod: payment.paymentMethod,
    amount: payment.amount.toString(),
    status: payment.status,
    reference: payment.reference,
    receivedAt: payment.receivedAt?.toISOString() ?? null,
    recordedByUserId: payment.recordedByUserId.toString(),
  };
}

function serializeBill(sale) {
  const totalCents = parseMoneyToCents(sale.totalAmount);
  const paidCents = (sale.payments || [])
    .filter((payment) => payment.status === "COMPLETED")
    .reduce(
      (sum, payment) => sum + parseMoneyToCents(payment.amount),
      0n
    );
  const balanceDueCents = paidCents >= totalCents ? 0n : totalCents - paidCents;
  const changeCents = paidCents > totalCents ? paidCents - totalCents : 0n;

  return {
    saleId: sale.id.toString(),
    transactionNumber: sale.saleNumber,
    invoiceId: sale.invoiceNumber,
    status: sale.status,
    soldAt: sale.soldAt.toISOString(),
    currency: sale.currency,
    customer: sale.customer
      ? {
          id: sale.customer.id.toString(),
          name: sale.customer.name,
          phone: sale.customer.phone,
        }
      : null,
    customerName: sale.customerNameSnapshot,
    cashierUserId: sale.cashierUserId.toString(),
    cashierName: sale.cashier?.displayName ?? null,
    subtotal: sale.subtotal.toString(),
    discountAmount: sale.discountAmount.toString(),
    taxAmount: sale.taxAmount.toString(),
    totalAmount: sale.totalAmount.toString(),
    items: (sale.items || []).map(serializeSaleItem),
    payments: (sale.payments || []).map(serializePayment),
    paidAmount: formatCents(paidCents),
    balanceDue: formatCents(balanceDueCents),
    changeDue: formatCents(changeCents),
  };
}

function resultError(res, result) {
  if (result.notFound) {
    return res.status(404).json({ success: false, message: "Sale not found." });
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
  return null;
}

export function createSaleFulfillmentRouter(
  prisma,
  { stockService = createSaleStockService(prisma) } = {}
) {
  const router = Router();
  router.use(requireActor);

  router.post("/:saleId/stock-deduction", async (req, res, next) => {
    const saleId = parseId(req.params.saleId);
    if (saleId === null) {
      return res.status(400).json({
        success: false,
        message: "Sale ID must be a positive integer.",
      });
    }
    try {
      const result = await stockService.deductSaleStock({
        saleId,
        actorId: getActorId(req),
      });
      const errorResponse = resultError(res, result);
      if (errorResponse) return errorResponse;
      return res.status(result.replayed ? 200 : 201).json({
        success: true,
        message: result.replayed
          ? "Existing stock allocations returned."
          : "Stock validated and deducted successfully.",
        data: {
          saleId: result.record.id.toString(),
          status: result.record.status,
          allocations: result.allocations.map(stockService.serializeAllocation),
        },
      });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/:saleId/payments", async (req, res, next) => {
    const saleId = parseId(req.params.saleId);
    if (saleId === null) {
      return res.status(400).json({
        success: false,
        message: "Sale ID must be a positive integer.",
      });
    }
    const parsedBody = createSalePaymentSchema.safeParse(req.body);
    if (!parsedBody.success) return sendValidationError(res, parsedBody.error);

    try {
      const stockResult = await stockService.deductSaleStock({
        saleId,
        actorId: getActorId(req),
      });
      const stockError = resultError(res, stockResult);
      if (stockError) return stockError;

      const result = await prisma.$transaction(async (tx) => {
        const sale = await tx.sale.findUnique({
          where: { id: saleId },
          include: {
            items: { orderBy: { lineNumber: "asc" } },
            payments: { orderBy: { createdAt: "asc" } },
          },
        });
        if (!sale) return { notFound: true };
        if (sale.status === "CANCELLED" || sale.status === "REFUNDED") {
          return { conflict: "Payments cannot be recorded for a cancelled or refunded sale." };
        }
        if (sale.status === "COMPLETED") {
          return { conflict: "This sale is already completed." };
        }

        const totalCents = parseMoneyToCents(sale.totalAmount);
        const paidCents = sale.payments
          .filter((payment) => payment.status === "COMPLETED")
          .reduce(
            (sum, payment) => sum + parseMoneyToCents(payment.amount),
            0n
          );
        const amountCents = parseMoneyToCents(parsedBody.data.amount);
        const newPaidCents = paidCents + amountCents;
        const receivedAt = new Date();
        const payment = await tx.salePayment.create({
          data: {
            saleId,
            paymentMethod: parsedBody.data.paymentMethod,
            amount: parsedBody.data.amount,
            status: "COMPLETED",
            reference: parsedBody.data.reference || null,
            receivedAt,
            recordedByUserId: getActorId(req),
          },
        });
        if (newPaidCents >= totalCents) {
          await tx.sale.update({
            where: { id: saleId },
            data: { status: "COMPLETED" },
          });
        }
        return {
          payment,
          paidCents: newPaidCents,
          totalCents,
          completed: newPaidCents >= totalCents,
        };
      });

      if (result.notFound) {
        return res.status(404).json({ success: false, message: "Sale not found." });
      }
      if (result.conflict) {
        return res.status(409).json({ success: false, message: result.conflict });
      }
      const balanceDueCents =
        result.paidCents >= result.totalCents
          ? 0n
          : result.totalCents - result.paidCents;
      const changeCents =
        result.paidCents > result.totalCents
          ? result.paidCents - result.totalCents
          : 0n;
      return res.status(201).json({
        success: true,
        message: result.completed
          ? "Payment recorded and sale completed."
          : "Partial payment recorded; the sale remains open.",
        data: {
          payment: serializePayment(result.payment),
          paidAmount: formatCents(result.paidCents),
          balanceDue: formatCents(balanceDueCents),
          changeDue: formatCents(changeCents),
          saleStatus: result.completed ? "COMPLETED" : "DRAFT",
        },
      });
    } catch (error) {
      return next(error);
    }
  });

  router.get("/:saleId/bill", async (req, res, next) => {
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
        include: {
          customer: { select: { id: true, name: true, phone: true } },
          cashier: { select: { displayName: true } },
          items: { orderBy: { lineNumber: "asc" } },
          payments: { orderBy: { createdAt: "asc" } },
        },
      });
      if (!sale) {
        return res.status(404).json({ success: false, message: "Sale not found." });
      }
      return res.status(200).json({
        success: true,
        data: serializeBill(sale),
      });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
