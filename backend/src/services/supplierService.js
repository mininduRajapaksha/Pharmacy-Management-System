export class SupplierServiceError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = "SupplierServiceError";
    this.statusCode = statusCode;
  }
}

const serializeSupplier = (supplier) => ({
  ...supplier,
  id: String(supplier.id),
  createdAt: supplier.createdAt.toISOString(),
  updatedAt: supplier.updatedAt.toISOString(),
});

const serializeHistoryItem = (order) => ({
  ...order,
  id: String(order.id),
  orderDate: order.orderDate.toISOString().slice(0, 10),
  expectedDate: order.expectedDate?.toISOString().slice(0, 10) ?? null,
  subtotal: String(order.subtotal),
  taxAmount: String(order.taxAmount),
  totalAmount: String(order.totalAmount),
  createdAt: order.createdAt.toISOString(),
  goodsReceipts: order.goodsReceipts.map((receipt) => ({
    ...receipt,
    id: String(receipt.id),
    receivedAt: receipt.receivedAt.toISOString(),
  })),
});

const mapError = (error) => {
  if (error?.code === "P2002") {
    return new SupplierServiceError(
      "A supplier with this code already exists",
      409
    );
  }
  if (error?.code === "P2025") {
    return new SupplierServiceError("Supplier not found", 404);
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

const paginate = (result, page, limit, serialize) => ({
  items: result.items.map(serialize),
  pagination: {
    page,
    limit,
    total: result.total,
    totalPages: Math.ceil(result.total / limit),
  },
});

export const createSupplierService = (repository) => ({
  async list({ search, status, page, limit }) {
    const result = await run(() =>
      repository.list({
        search: search || undefined,
        status,
        skip: (page - 1) * limit,
        take: limit,
      })
    );
    return paginate(result, page, limit, serializeSupplier);
  },

  async get(id) {
    const supplier = await run(() => repository.findById(BigInt(id)));
    if (!supplier) {
      throw new SupplierServiceError("Supplier not found", 404);
    }
    return serializeSupplier(supplier);
  },

  async create(input) {
    const supplier = await run(() =>
      repository.create({ ...input, status: "ACTIVE" })
    );
    return serializeSupplier(supplier);
  },

  async update(id, input) {
    const supplier = await run(() =>
      repository.update(BigInt(id), input)
    );
    return serializeSupplier(supplier);
  },

  async setStatus(id, status) {
    const supplier = await run(() =>
      repository.setStatus(BigInt(id), status)
    );
    return serializeSupplier(supplier);
  },

  async purchaseHistory(id, { page, limit }) {
    const supplierId = BigInt(id);
    const supplier = await run(() => repository.findById(supplierId));
    if (!supplier) {
      throw new SupplierServiceError("Supplier not found", 404);
    }
    const result = await run(() =>
      repository.purchaseHistory({
        supplierId,
        skip: (page - 1) * limit,
        take: limit,
      })
    );
    return paginate(result, page, limit, serializeHistoryItem);
  },
});