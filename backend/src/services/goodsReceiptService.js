export class GoodsReceiptServiceError extends Error {
  constructor(message, statusCode, errors = []) {
    super(message);
    this.name = "GoodsReceiptServiceError";
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

const serializeDate = (date) =>
  date instanceof Date ? date.toISOString() : date;

const serializeGoodsReceipt = (receipt) => ({
  id: String(receipt.id),
  receiptNumber: receipt.receiptNumber,
  purchaseOrderId: String(receipt.purchaseOrderId),
  supplierDeliveryNumber: receipt.supplierDeliveryNumber,
  receivedByUserId:
    receipt.receivedByUserId === undefined
      ? undefined
      : String(receipt.receivedByUserId),
  receivedAt: serializeDate(receipt.receivedAt),
  status: receipt.status,
  notes: receipt.notes,
  purchaseOrder: receipt.purchaseOrder
    ? {
        id: String(receipt.purchaseOrder.id),
        poNumber: receipt.purchaseOrder.poNumber,
        status: receipt.purchaseOrder.status,
        supplier: receipt.purchaseOrder.supplier
          ? {
              id: String(receipt.purchaseOrder.supplier.id),
              supplierCode: receipt.purchaseOrder.supplier.supplierCode,
              name: receipt.purchaseOrder.supplier.name,
            }
          : undefined,
      }
    : undefined,
  receivedBy: receipt.receivedBy
    ? {
        id: String(receipt.receivedBy.id),
        displayName: receipt.receivedBy.displayName,
      }
    : undefined,
  items: receipt.items?.map((item) => ({
    id: String(item.id),
    lineNumber: item.lineNumber,
    purchaseOrderItemId: String(item.purchaseOrderItemId),
    medicineBatchId: String(item.medicineBatchId),
    receivedQuantity: String(item.receivedQuantity),
    damagedQuantity: String(item.damagedQuantity ?? "0"),
    actualUnitCost: String(item.actualUnitCost),
    orderedQuantity: item.purchaseOrderItem
      ? String(item.purchaseOrderItem.orderedQuantity)
      : undefined,
    medicine: item.purchaseOrderItem?.medicine
      ? {
          id: String(item.purchaseOrderItem.medicine.id),
          code: item.purchaseOrderItem.medicine.code,
          name: item.purchaseOrderItem.medicine.name,
          baseUnit: item.purchaseOrderItem.medicine.baseUnit,
        }
      : undefined,
    batch: item.medicineBatch
      ? {
          id: String(item.medicineBatch.id),
          batchNumber: item.medicineBatch.batchNumber,
          manufacturedOn: serializeDate(item.medicineBatch.manufacturedOn)
            ?.slice(0, 10),
          expiryDate: serializeDate(item.medicineBatch.expiryDate)?.slice(0, 10),
          status: item.medicineBatch.status,
        }
      : undefined,
  })),
  itemCount: receipt._count?.items,
  createdAt: serializeDate(receipt.createdAt),
  updatedAt: serializeDate(receipt.updatedAt),
});

const mapError = (error) => {
  if (error?.code === "P2002") {
    return new GoodsReceiptServiceError(
      "Receipt or medicine batch conflicts with an existing record",
      409
    );
  }
  if (error?.code === "P2003") {
    return new GoodsReceiptServiceError(
      "A referenced purchase order, batch, medicine, or user does not exist",
      404
    );
  }
  if (error?.code === "P2025") {
    return new GoodsReceiptServiceError("Goods receipt not found", 404);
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
  items: result.items.map(serializeGoodsReceipt),
  pagination: {
    page,
    limit,
    total: result.total,
    totalPages: Math.ceil(result.total / limit),
  },
});

export const createGoodsReceiptService = (repository) => ({
  async list({ purchaseOrderId, status, page, limit }) {
    const result = await run(() =>
      repository.list({
        purchaseOrderId: purchaseOrderId ? BigInt(purchaseOrderId) : undefined,
        status,
        skip: (page - 1) * limit,
        take: limit,
      })
    );
    return paginate(result, page, limit);
  },

  async get(id) {
    const receipt = await run(() => repository.findById(BigInt(id)));
    if (!receipt) {
      throw new GoodsReceiptServiceError("Goods receipt not found", 404);
    }
    return serializeGoodsReceipt(receipt);
  },

  async create(input, actorUserId) {
    const receipt = await run(() => repository.createDraft(input, actorUserId));
    return serializeGoodsReceipt(receipt);
  },

  async confirm(id, actorUserId) {
    const receipt = await run(() =>
      repository.confirm(BigInt(id), actorUserId)
    );
    if (!receipt) {
      throw new GoodsReceiptServiceError("Goods receipt not found", 404);
    }
    return serializeGoodsReceipt(receipt);
  },

  async cancel(id) {
    const receipt = await run(() => repository.cancel(BigInt(id)));
    if (!receipt) {
      throw new GoodsReceiptServiceError("Goods receipt not found", 404);
    }
    return serializeGoodsReceipt(receipt);
  },
});
