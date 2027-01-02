import { Router } from "express";

import { salesHistoryQuerySchema } from "../validators/salesHistoryValidators.js";

const MAX_UNSIGNED_BIGINT = 18446744073709551615n;
const ID_PATTERN = /^[1-9]\d{0,19}$/;
const HISTORY_STATUSES = ["COMPLETED", "REFUNDED", "PARTIALLY_REFUNDED"];

function parseId(value) {
  if (!ID_PATTERN.test(value)) return null;
  const id = BigInt(value);
  return id <= MAX_UNSIGNED_BIGINT ? id : null;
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

function getActorId(req) {
  if (!req.user?.id || !ID_PATTERN.test(String(req.user.id))) return null;
  const id = BigInt(req.user.id);
  return id <= MAX_UNSIGNED_BIGINT ? id : null;
}

function requireActor(req, res, next) {
  if (getActorId(req) === null) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required to view sales history.",
    });
  }
  return next();
}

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

function historyInclude() {
  return {
    items: { orderBy: { lineNumber: "asc" } },
    payments: { orderBy: { createdAt: "asc" } },
  };
}

export function createSalesHistoryRouter(prisma) {
  const router = Router();
  router.use(requireActor);

  router.get("/history", async (req, res, next) => {
    const parsedQuery = salesHistoryQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) return sendValidationError(res, parsedQuery.error);
    const { search, status, customerId, fromDate, toDate, page, limit } =
      parsedQuery.data;
    const where = {
      status: status ? status : { in: HISTORY_STATUSES },
      ...(customerId ? { customerId: BigInt(customerId) } : {}),
      ...(fromDate || toDate
        ? {
            soldAt: {
              ...(fromDate
                ? { gte: new Date(`${fromDate}T00:00:00.000Z`) }
                : {}),
              ...(toDate
                ? { lte: new Date(`${toDate}T23:59:59.999Z`) }
                : {}),
            },
          }
        : {}),
      ...(search
        ? {
            OR: [
              { saleNumber: { contains: search } },
              { invoiceNumber: { contains: search } },
              { customerNameSnapshot: { contains: search } },
            ],
          }
        : {}),
    };
    try {
      const [sales, total] = await Promise.all([
        prisma.sale.findMany({
          where,
          include: historyInclude(),
          orderBy: [{ soldAt: "desc" }, { id: "desc" }],
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.sale.count({ where }),
      ]);
      return res.status(200).json({
        success: true,
        data: {
          sales: sales.map(serializeSale),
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

  router.get("/history/:saleId", async (req, res, next) => {
    const saleId = parseId(req.params.saleId);
    if (saleId === null) {
      return res.status(400).json({
        success: false,
        message: "Sale ID must be a positive integer.",
      });
    }
    try {
      const sale = await prisma.sale.findFirst({
        where: {
          id: saleId,
          status: { in: HISTORY_STATUSES },
        },
        include: historyInclude(),
      });
      if (!sale) {
        return res.status(404).json({
          success: false,
          message: "Completed sale not found.",
        });
      }
      return res.status(200).json({ success: true, data: serializeSale(sale) });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
