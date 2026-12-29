export class BatchServiceError extends Error {
  constructor(message, statusCode, errors = []) {
    super(message);
    this.name = "BatchServiceError";
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

const QUANTITY_SCALE = 1000n;

const toScaledQuantity = (value) => {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * QUANTITY_SCALE + BigInt(fraction.padEnd(3, "0"));
};

const fromScaledQuantity = (value) => {
  const whole = value / QUANTITY_SCALE;
  const fraction = String(value % QUANTITY_SCALE)
    .padStart(3, "0")
    .replace(/0+$/, "");

  return fraction ? `${whole}.${fraction}` : String(whole);
};

const dateOnly = (value) => new Date(value).toISOString().slice(0, 10);

const serializeBatch = (batch) => {
  const saleable = batch.batchStock?.quantitySaleable ?? "0";
  const quarantined = batch.batchStock?.quantityQuarantined ?? "0";
  const total = toScaledQuantity(saleable) + toScaledQuantity(quarantined);

  return {
    id: String(batch.id),
    medicineId: String(batch.medicineId),
    batchNumber: batch.batchNumber,
    manufacturedOn: dateOnly(batch.manufacturedOn),
    expiryDate: dateOnly(batch.expiryDate),
    purchasePrice: String(batch.purchasePrice),
    quantity: fromScaledQuantity(total),
    quantitySaleable: String(saleable),
    quantityQuarantined: String(quarantined),
    status: batch.status,
    medicine: {
      id: String(batch.medicine.id),
      code: batch.medicine.code,
      name: batch.medicine.name,
      baseUnit: batch.medicine.baseUnit,
    },
    createdAt: batch.createdAt.toISOString(),
    updatedAt: batch.updatedAt.toISOString(),
  };
};

const mapRepositoryError = (error) => {
  if (error?.code === "P2002") {
    return new BatchServiceError(
      "A batch with this number already exists for the medicine",
      409
    );
  }

  if (error?.code === "P2025") {
    return new BatchServiceError("The related batch or stock record no longer exists", 404);
  }

  if (error?.code === "P2003") {
    return new BatchServiceError("A referenced medicine or user does not exist", 404);
  }

  if (error?.code === "BATCH_STOCK_CONFLICT") {
    return new BatchServiceError(
      "Batch stock changed concurrently or the requested quantity conflicts with quarantined stock",
      409
    );
  }

  return error;
};

const runRepositoryOperation = async (operation) => {
  try {
    return await operation();
  } catch (error) {
    throw mapRepositoryError(error);
  }
};

export const createBatchService = (repository, clock = () => new Date()) => ({
  async listBatches({ medicineId, search, page, limit }) {
    const where = {
      medicineId: medicineId ? BigInt(medicineId) : undefined,
      search: search || undefined,
    };
    const skip = (page - 1) * limit;
    const result = await runRepositoryOperation(() =>
      repository.listBatches({ where, skip, take: limit })
    );

    return {
      items: result.items.map(serializeBatch),
      pagination: {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      },
    };
  },

  async getBatch(id) {
    const batch = await runRepositoryOperation(() =>
      repository.findBatchById(BigInt(id))
    );

    if (!batch) {
      throw new BatchServiceError("Batch not found", 404);
    }

    return serializeBatch(batch);
  },

  async createBatch(input, actorUserId) {
    const medicineId = BigInt(input.medicineId);
    const medicine = await runRepositoryOperation(() =>
      repository.findMedicineById(medicineId)
    );

    if (!medicine) {
      throw new BatchServiceError("Medicine not found", 404);
    }

    const status =
      input.expiryDate < clock().toISOString().slice(0, 10)
        ? "EXPIRED"
        : "ACTIVE";
    const batch = await runRepositoryOperation(() =>
      repository.createBatch({
        medicineId,
        batchNumber: input.batchNumber,
        manufacturedOn: new Date(`${input.manufacturedOn}T00:00:00.000Z`),
        expiryDate: new Date(`${input.expiryDate}T00:00:00.000Z`),
        purchasePrice: input.purchasePrice,
        quantity: input.quantity,
        createdByUserId: actorUserId,
        status,
        stockBucket: status === "EXPIRED" ? "QUARANTINED" : "SALEABLE",
      })
    );

    return serializeBatch(batch);
  },

  async updateBatch(id, input, actorUserId) {
    const batchId = BigInt(id);
    const existingBatch = await runRepositoryOperation(() =>
      repository.findBatchById(batchId)
    );

    if (!existingBatch) {
      throw new BatchServiceError("Batch not found", 404);
    }

    const manufacturedOn = input.manufacturedOn
      ? input.manufacturedOn
      : dateOnly(existingBatch.manufacturedOn);
    const expiryDate = input.expiryDate
      ? input.expiryDate
      : dateOnly(existingBatch.expiryDate);

    if (manufacturedOn >= expiryDate) {
      throw new BatchServiceError(
        "Expiry date must be later than the manufacturing date",
        400,
        [{ field: "expiryDate", message: "Expiry date must be later than the manufacturing date" }]
      );
    }

    const update = {
      ...input,
      ...(input.manufacturedOn && {
        manufacturedOn: new Date(`${input.manufacturedOn}T00:00:00.000Z`),
      }),
      ...(input.expiryDate && {
        expiryDate: new Date(`${input.expiryDate}T00:00:00.000Z`),
      }),
      actorUserId,
      today: clock().toISOString().slice(0, 10),
    };
    const updatedBatch = await runRepositoryOperation(() =>
      repository.updateBatch(batchId, update)
    );

    if (!updatedBatch) {
      throw new BatchServiceError("Batch not found", 404);
    }

    return serializeBatch(updatedBatch);
  },
});
