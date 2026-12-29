export class PurchaseOrderServiceError extends Error {
  constructor(message, statusCode, errors = []) {
    super(message);
    this.name = "PurchaseOrderServiceError";
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

const toScaled = (value, scale) => {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * scale + BigInt(fraction.padEnd(String(scale).length - 1, "0"));
};

const toCents = (value) => {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
};

const fromCents = (value) => {
  const whole = value / 100n;
  const fraction = String(value % 100n).padStart(2, "0");
  return `${whole}.${fraction}`;
};

const MAX_MONEY_CENTS = 9999999999999n;

export const calculatePurchaseOrderTotals = (items) => {
  let subtotalCents = 0n;
  let taxCents = 0n;
  const calculatedItems = items.map((item) => {
    const quantityThousandths = toScaled(item.orderedQuantity, 1000n);
    const unitCostCents = toCents(item.unitCost);
    const taxRateTenThousandths = toScaled(item.taxRate, 10000n);
    const lineCents =
      (quantityThousandths * unitCostCents + 500n) / 1000n;
    const lineTaxCents =
      (lineCents * taxRateTenThousandths + 500000n) / 1000000n;

    subtotalCents += lineCents;
    taxCents += lineTaxCents;
    return {
      ...item,
      lineTotal: fromCents(lineCents),
    };
  });

  const totalCents = subtotalCents + taxCents;
  if (
    subtotalCents > MAX_MONEY_CENTS ||
    taxCents > MAX_MONEY_CENTS ||
    totalCents > MAX_MONEY_CENTS ||
    calculatedItems.some(
      (item) => toCents(item.lineTotal) > MAX_MONEY_CENTS
    )
  ) {
    throw new PurchaseOrderServiceError(
      "Purchase-order totals exceed the supported currency precision",
      400
    );
  }

  return {
    items: calculatedItems,
    subtotal: fromCents(subtotalCents),
    taxAmount: fromCents(taxCents),
    totalAmount: fromCents(totalCents),
  };
};

const serializePurchaseOrder = (order) => ({
  id: String(order.id),
  poNumber: order.poNumber,
  supplierId: String(order.supplierId),
  orderDate: order.orderDate.toISOString().slice(0, 10),
  expectedDate: order.expectedDate?.toISOString().slice(0, 10) ?? null,
  status: order.status,
  currency: order.currency,
  subtotal: String(order.subtotal),
  taxAmount: String(order.taxAmount),
  totalAmount: String(order.totalAmount),
  notes: order.notes,
  supplier: order.supplier
    ? {
        id: String(order.supplier.id),
        supplierCode: order.supplier.supplierCode,
        name: order.supplier.name,
        status: order.supplier.status,
      }
    : undefined,
  createdBy: order.createdBy
    ? {
        id: String(order.createdBy.id),
        displayName: order.createdBy.displayName,
      }
    : undefined,
  approvedBy: order.approvedBy
    ? {
        id: String(order.approvedBy.id),
        displayName: order.approvedBy.displayName,
      }
    : null,
  items: order.items?.map((item) => ({
    id: String(item.id),
    lineNumber: item.lineNumber,
    medicineId: String(item.medicineId),
    orderedQuantity: String(item.orderedQuantity),
    unitCost: String(item.unitCost),
    taxRate: String(item.taxRate),
    lineTotal: String(item.lineTotal),
    medicine: item.medicine
      ? {
          id: String(item.medicine.id),
          code: item.medicine.code,
          name: item.medicine.name,
          baseUnit: item.medicine.baseUnit,
        }
      : undefined,
  })),
  statusHistory: order.statusHistory?.map((history) => ({
    id: String(history.id),
    fromStatus: history.fromStatus,
    toStatus: history.toStatus,
    changedAt: history.changedAt.toISOString(),
    note: history.note,
    changedBy: {
      id: String(history.changedBy.id),
      displayName: history.changedBy.displayName,
    },
  })),
  createdAt: order.createdAt.toISOString(),
  updatedAt: order.updatedAt.toISOString(),
});

const mapError = (error) => {
  if (error?.code === "P2002") {
    return new PurchaseOrderServiceError(
      "Purchase-order number or line conflicts with an existing record",
      409
    );
  }
  if (error?.code === "P2003") {
    return new PurchaseOrderServiceError(
      "A referenced supplier, medicine, or user does not exist",
      404
    );
  }
  if (error?.code === "P2025") {
    return new PurchaseOrderServiceError("Purchase order not found", 404);
  }
  return error;
};

const run = async (operation) => {
  try {
    return await operation();
  } catch (error) {
    throw mapError(error);
  }
};

const paginate = (result, page, limit) => ({
  items: result.items.map(serializePurchaseOrder),
  pagination: {
    page,
    limit,
    total: result.total,
    totalPages: Math.ceil(result.total / limit),
  },
});

export const createPurchaseOrderService = (repository) => ({
  async list({ supplierId, status, page, limit }) {
    const result = await run(() =>
      repository.list({
        supplierId: supplierId ? BigInt(supplierId) : undefined,
        status,
        skip: (page - 1) * limit,
        take: limit,
      })
    );
    return paginate(result, page, limit);
  },

  async get(id) {
    const order = await run(() => repository.findById(BigInt(id)));
    if (!order) {
      throw new PurchaseOrderServiceError("Purchase order not found", 404);
    }
    return serializePurchaseOrder(order);
  },

  async create(input, actorUserId) {
    const totals = calculatePurchaseOrderTotals(input.items);
    const order = await run(() =>
      repository.create(
        {
          ...input,
          supplierId: BigInt(input.supplierId),
          ...totals,
          items: totals.items.map((item) => ({
            ...item,
            medicineId: BigInt(item.medicineId),
          })),
        },
        actorUserId
      )
    );
    return serializePurchaseOrder(order);
  },

  async update(id, input) {
    const totals = calculatePurchaseOrderTotals(input.items);
    const order = await run(() =>
      repository.update(
        BigInt(id),
        {
          ...input,
          supplierId: BigInt(input.supplierId),
          ...totals,
          items: totals.items.map((item) => ({
            ...item,
            medicineId: BigInt(item.medicineId),
          })),
        }
      )
    );
    if (!order) {
      throw new PurchaseOrderServiceError("Purchase order not found", 404);
    }
    return serializePurchaseOrder(order);
  },

  async transition(id, action, actorUserId, note) {
    const order = await run(() =>
      repository.transition(BigInt(id), action, actorUserId, note)
    );
    if (!order) {
      throw new PurchaseOrderServiceError("Purchase order not found", 404);
    }
    return serializePurchaseOrder(order);
  },
});
