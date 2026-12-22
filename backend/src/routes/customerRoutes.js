import { randomUUID } from "node:crypto";
import { Router } from "express";

import {
  createCustomerSchema,
  customerListQuerySchema,
  customerStatusSchema,
  purchaseHistoryQuerySchema,
  updateCustomerSchema,
} from "../validators/customerValidators.js";

const CUSTOMER_ID_PATTERN = /^[1-9]\d{0,19}$/;
const MAX_UNSIGNED_BIGINT = 18446744073709551615n;

function parseCustomerId(value) {
  if (!CUSTOMER_ID_PATTERN.test(value)) return null;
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

function serializeCustomer(customer) {
  return {
    id: customer.id.toString(),
    customerNumber: customer.customerNumber,
    name: customer.name,
    contactNumber: customer.phone,
    email: customer.email,
    address: customer.address,
    notes: customer.notes,
    status: customer.status,
    registeredDate: customer.createdAt.toISOString().slice(0, 10),
    createdAt: customer.createdAt.toISOString(),
    updatedAt: customer.updatedAt.toISOString(),
  };
}

function serializePurchase(sale) {
  return {
    id: sale.id.toString(),
    transactionNumber: sale.saleNumber,
    invoiceId: sale.invoiceNumber,
    date: sale.soldAt.toISOString(),
    status: sale.status,
    currency: sale.currency,
    subtotal: sale.subtotal.toString(),
    discountAmount: sale.discountAmount.toString(),
    taxAmount: sale.taxAmount.toString(),
    totalAmount: sale.totalAmount.toString(),
    items: sale.items.map((item) => ({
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
    payments: sale.payments.map((payment) => ({
      id: payment.id.toString(),
      paymentMethod: payment.paymentMethod,
      amount: payment.amount.toString(),
      status: payment.status,
      reference: payment.reference,
      receivedAt: payment.receivedAt?.toISOString() ?? null,
    })),
  };
}

function mapCustomerFields(fields) {
  const data = { ...fields };
  if (Object.hasOwn(data, "contactNumber")) {
    data.phone = data.contactNumber;
    delete data.contactNumber;
  }
  for (const field of ["email", "address", "notes"]) {
    if (Object.hasOwn(data, field) && data[field] === "") {
      data[field] = null;
    }
  }
  return data;
}

function sendDatabaseError(error, next) {
  if (error?.code === "P2002") {
    return next(
      Object.assign(new Error("A customer with this unique value already exists."), {
        statusCode: 409,
      })
    );
  }
  return next(error);
}

export function createCustomerRouter(prisma) {
  const router = Router();

  router.get("/", async (req, res, next) => {
    const parsedQuery = customerListQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) return sendValidationError(res, parsedQuery.error);

    const { search, status, page, limit } = parsedQuery.data;
    const where = {
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { phone: { contains: search } },
            ],
          }
        : {}),
    };

    try {
      const [customers, total] = await Promise.all([
        prisma.customer.findMany({
          where,
          orderBy: [{ name: "asc" }, { id: "asc" }],
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.customer.count({ where }),
      ]);

      return res.status(200).json({
        success: true,
        data: {
          customers: customers.map(serializeCustomer),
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

  router.post("/", async (req, res, next) => {
    const parsedBody = createCustomerSchema.safeParse(req.body);
    if (!parsedBody.success) return sendValidationError(res, parsedBody.error);

    try {
      const customer = await prisma.customer.create({
        data: {
          ...mapCustomerFields(parsedBody.data),
          customerNumber: `CUS-${randomUUID().toUpperCase()}`,
          status: "ACTIVE",
        },
      });
      return res.status(201).json({
        success: true,
        message: "Customer registered successfully.",
        data: serializeCustomer(customer),
      });
    } catch (error) {
      return sendDatabaseError(error, next);
    }
  });

  router.get("/:customerId/purchase-history", async (req, res, next) => {
    const customerId = parseCustomerId(req.params.customerId);
    if (customerId === null) {
      return res.status(400).json({
        success: false,
        message: "Customer ID must be a positive integer.",
      });
    }

    const parsedQuery = purchaseHistoryQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) return sendValidationError(res, parsedQuery.error);

    try {
      const customer = await prisma.customer.findUnique({
        where: { id: customerId },
      });
      if (!customer) {
        return res.status(404).json({
          success: false,
          message: "Customer not found.",
        });
      }

      const where = { customerId, status: "COMPLETED" };
      const { page, limit } = parsedQuery.data;
      const [sales, total] = await Promise.all([
        prisma.sale.findMany({
          where,
          include: {
            items: { orderBy: { lineNumber: "asc" } },
            payments: { orderBy: { createdAt: "asc" } },
          },
          orderBy: [{ soldAt: "desc" }, { id: "desc" }],
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.sale.count({ where }),
      ]);

      return res.status(200).json({
        success: true,
        data: {
          customer: serializeCustomer(customer),
          purchases: sales.map(serializePurchase),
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

  router.get("/:customerId", async (req, res, next) => {
    const customerId = parseCustomerId(req.params.customerId);
    if (customerId === null) {
      return res.status(400).json({
        success: false,
        message: "Customer ID must be a positive integer.",
      });
    }

    try {
      const customer = await prisma.customer.findUnique({
        where: { id: customerId },
      });
      if (!customer) {
        return res.status(404).json({
          success: false,
          message: "Customer not found.",
        });
      }
      return res.status(200).json({
        success: true,
        data: serializeCustomer(customer),
      });
    } catch (error) {
      return next(error);
    }
  });

  router.patch("/:customerId", async (req, res, next) => {
    const customerId = parseCustomerId(req.params.customerId);
    if (customerId === null) {
      return res.status(400).json({
        success: false,
        message: "Customer ID must be a positive integer.",
      });
    }

    const parsedBody = updateCustomerSchema.safeParse(req.body);
    if (!parsedBody.success) return sendValidationError(res, parsedBody.error);

    try {
      const existing = await prisma.customer.findUnique({
        where: { id: customerId },
      });
      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Customer not found.",
        });
      }
      const customer = await prisma.customer.update({
        where: { id: customerId },
        data: mapCustomerFields(parsedBody.data),
      });
      return res.status(200).json({
        success: true,
        message: "Customer updated successfully.",
        data: serializeCustomer(customer),
      });
    } catch (error) {
      return sendDatabaseError(error, next);
    }
  });

  router.patch("/:customerId/status", async (req, res, next) => {
    const customerId = parseCustomerId(req.params.customerId);
    if (customerId === null) {
      return res.status(400).json({
        success: false,
        message: "Customer ID must be a positive integer.",
      });
    }

    const parsedBody = customerStatusSchema.safeParse(req.body);
    if (!parsedBody.success) return sendValidationError(res, parsedBody.error);

    try {
      const existing = await prisma.customer.findUnique({
        where: { id: customerId },
      });
      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Customer not found.",
        });
      }
      const customer = await prisma.customer.update({
        where: { id: customerId },
        data: { status: parsedBody.data.status },
      });
      return res.status(200).json({
        success: true,
        message: `Customer ${parsedBody.data.status.toLowerCase()} successfully.`,
        data: serializeCustomer(customer),
      });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
