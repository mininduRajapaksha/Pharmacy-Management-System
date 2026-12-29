export class InventoryAlertServiceError extends Error {
  constructor(message, statusCode, errors = []) {
    super(message);
    this.name = "InventoryAlertServiceError";
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

const serializeAlert = (alert) => ({
  id: String(alert.id),
  alertType: alert.alertType,
  medicineId: String(alert.medicineId),
  batchId: alert.batchId === null ? null : String(alert.batchId),
  dedupeKey: alert.dedupeKey,
  status: alert.status,
  detectedAt: alert.detectedAt.toISOString(),
  acknowledgedByUserId:
    alert.acknowledgedByUserId === null
      ? null
      : alert.acknowledgedByUserId === undefined
        ? undefined
        : String(alert.acknowledgedByUserId),
  acknowledgedAt: alert.acknowledgedAt?.toISOString() ?? null,
  resolvedAt: alert.resolvedAt?.toISOString() ?? null,
  medicine: alert.medicine
    ? {
        id: String(alert.medicine.id),
        code: alert.medicine.code,
        name: alert.medicine.name,
        baseUnit: alert.medicine.baseUnit,
        minimumStockLevel: String(alert.medicine.reorderLevel),
      }
    : undefined,
  batch: alert.batch
    ? {
        id: String(alert.batch.id),
        batchNumber: alert.batch.batchNumber,
        expiryDate: alert.batch.expiryDate.toISOString().slice(0, 10),
        status: alert.batch.status,
        saleableQuantity: String(
          alert.batch.batchStock?.quantitySaleable ?? "0"
        ),
        quarantinedQuantity: String(
          alert.batch.batchStock?.quantityQuarantined ?? "0"
        ),
      }
    : null,
  acknowledgedBy: alert.acknowledgedBy
    ? {
        id: String(alert.acknowledgedBy.id),
        displayName: alert.acknowledgedBy.displayName,
      }
    : undefined,
});

const mapError = (error) => {
  if (error?.code === "P2002") {
    return new InventoryAlertServiceError(
      "Inventory alert conflicts with an existing record",
      409
    );
  }
  if (error?.code === "P2003") {
    return new InventoryAlertServiceError(
      "A referenced medicine or user does not exist",
      404
    );
  }
  if (error?.code === "P2025") {
    return new InventoryAlertServiceError("Inventory alert not found", 404);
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
  items: result.items.map(serializeAlert),
  pagination: {
    page,
    limit,
    total: result.total,
    totalPages: Math.ceil(result.total / limit),
  },
});

export const createInventoryAlertService = (
  repository,
  clock = () => new Date()
) => ({
  async list({ alertType, status, medicineId, page, limit }) {
    const result = await run(() =>
      repository.list({
        alertType,
        status,
        medicineId: medicineId ? BigInt(medicineId) : undefined,
        skip: (page - 1) * limit,
        take: limit,
      })
    );
    return paginate(result, page, limit);
  },

  async get(id) {
    const alert = await run(() => repository.findById(BigInt(id)));
    if (!alert) {
      throw new InventoryAlertServiceError("Inventory alert not found", 404);
    }
    return serializeAlert(alert);
  },

  async updateMinimumStockLevel(medicineId, minimumStockLevel) {
    const medicine = await run(() =>
      repository.updateMinimumStockLevel(
        BigInt(medicineId),
        minimumStockLevel
      )
    );
    if (!medicine) {
      throw new InventoryAlertServiceError("Medicine not found", 404);
    }
    return {
      id: String(medicine.id),
      code: medicine.code,
      name: medicine.name,
      minimumStockLevel: String(medicine.reorderLevel),
      updatedAt: medicine.updatedAt.toISOString(),
    };
  },

  async scan(expiryWithinDays) {
    const today = clock().toISOString().slice(0, 10);
    return run(() => repository.scan({ expiryWithinDays, today }));
  },

  async acknowledge(id, userId) {
    const alert = await run(() =>
      repository.acknowledge(BigInt(id), userId)
    );
    if (!alert) {
      throw new InventoryAlertServiceError("Inventory alert not found", 404);
    }
    if (alert.status === "RESOLVED") {
      throw new InventoryAlertServiceError(
        "Resolved alerts cannot be acknowledged",
        409
      );
    }
    return serializeAlert(alert);
  },

  async resolve(id) {
    const alert = await run(() => repository.resolve(BigInt(id)));
    if (!alert) {
      throw new InventoryAlertServiceError("Inventory alert not found", 404);
    }
    return serializeAlert(alert);
  },
});

