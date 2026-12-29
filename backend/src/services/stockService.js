import { randomUUID } from "node:crypto";

import prisma from "../config/database.js";

const QUANTITY_SCALE = 1000n;
const sourceFields = {
  SALE: "saleBatchAllocationId",
  RECEIPT: "goodsReceiptItemId",
  RETURN: "salesReturnItemId",
  ADJUSTMENT: "stockAdjustmentItemId",
};
const bucketFields = {
  SALEABLE: "quantitySaleable",
  QUARANTINED: "quantityQuarantined",
};

export class StockServiceError extends Error {
  constructor(message, statusCode, code) {
    super(message);
    this.name = "StockServiceError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

const toScaledQuantity = (value) => {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * QUANTITY_SCALE + BigInt(fraction.padEnd(3, "0"));
};

const fromScaledQuantity = (value) => {
  const sign = value < 0n ? "-" : "";
  const absolute = value < 0n ? -value : value;
  const whole = absolute / QUANTITY_SCALE;
  const fraction = String(absolute % QUANTITY_SCALE)
    .padStart(3, "0")
    .replace(/0+$/, "");

  return `${sign}${whole}${fraction ? `.${fraction}` : ""}`;
};

const conflict = (message) => new StockServiceError(message, 409, "STOCK_CONFLICT");

const withStockErrors = async (operation) => {
  try {
    return await operation();
  } catch (error) {
    if (error?.code === "P2002") {
      throw conflict("A stock movement has already been posted for this source");
    }
    throw error;
  }
};

const readBatchState = async (transaction, batchId) => {
  const batch = await transaction.medicineBatch.findUnique({
    where: { id: batchId },
    select: {
      id: true,
      status: true,
      expiryDate: true,
      batchStock: {
        select: {
          quantitySaleable: true,
          quantityQuarantined: true,
          version: true,
        },
      },
    },
  });

  if (!batch) {
    throw new StockServiceError("Batch not found", 404);
  }

  const stock =
    batch.batchStock ||
    (await transaction.batchStock.create({
      data: {
        batchId,
        quantitySaleable: "0",
        quantityQuarantined: "0",
      },
      select: {
        quantitySaleable: true,
        quantityQuarantined: true,
        version: true,
      },
    }));

  return { ...batch, batchStock: stock };
};

const batchCanBeSold = (batch, today) =>
  batch.status === "ACTIVE" &&
  batch.expiryDate.toISOString().slice(0, 10) >= today;

const verifySourceRecord = async (
  transaction,
  { movementType, sourceId, batchId, quantity, disposition }
) => {
  let source;
  let sourceBatchId;
  let sourceQuantity;

  if (movementType === "SALE") {
    source = await transaction.saleItemBatchAllocation.findUnique({
      where: { id: BigInt(sourceId) },
      select: { batchId: true, quantity: true },
    });
    sourceBatchId = source?.batchId;
    sourceQuantity = source?.quantity;
  } else if (movementType === "RECEIPT") {
    source = await transaction.goodsReceiptItem.findUnique({
      where: { id: BigInt(sourceId) },
      select: { medicineBatchId: true, receivedQuantity: true },
    });
    sourceBatchId = source?.medicineBatchId;
    sourceQuantity = source?.receivedQuantity;
  } else if (movementType === "RETURN") {
    source = await transaction.salesReturnItem.findUnique({
      where: { id: BigInt(sourceId) },
      select: {
        quantity: true,
        disposition: true,
        saleItemBatchAllocation: { select: { batchId: true } },
      },
    });
    sourceBatchId = source?.saleItemBatchAllocation.batchId;
    sourceQuantity = source?.quantity;
    if (source && disposition !== source.disposition) {
      throw conflict("Return disposition does not match its persisted return item");
    }
  }

  if (
    !source ||
    sourceBatchId !== batchId ||
    toScaledQuantity(sourceQuantity) !== toScaledQuantity(quantity)
  ) {
    throw conflict("Stock movement does not match its persisted source record");
  }
};

const updateBalance = async (
  transaction,
  {
    batch,
    stockBucket,
    quantityBefore,
    quantityAfter,
    actorUserId,
    movementType,
    sourceId,
    note,
    occurredAt,
  }
) => {
  const delta = quantityAfter - quantityBefore;
  if (delta === 0n) {
    return null;
  }

  const field = bucketFields[stockBucket];
  if (!field) {
    throw new StockServiceError("Invalid stock bucket", 400);
  }

  if (quantityAfter < 0n) {
    throw conflict("The requested stock change would create a negative balance");
  }

  const sourceField = sourceFields[movementType];
  if (!sourceField) {
    throw new StockServiceError("Invalid stock movement type", 400);
  }

  const result = await transaction.batchStock.updateMany({
    where: {
      batchId: batch.id,
      version: batch.batchStock.version,
    },
    data: {
      [field]: { increment: fromScaledQuantity(delta) },
      version: { increment: 1 },
    },
  });

  if (result.count !== 1) {
    throw conflict("Stock changed concurrently; reload the batch and try again");
  }

  const sourceIdField =
    sourceId === undefined ? {} : { [sourceField]: BigInt(sourceId) };
  return transaction.stockMovement.create({
    data: {
      batchId: batch.id,
      movementType,
      stockBucket,
      quantityDelta: fromScaledQuantity(delta),
      quantityBefore: fromScaledQuantity(quantityBefore),
      quantityAfter: fromScaledQuantity(quantityAfter),
      actorUserId,
      occurredAt,
      note,
      ...sourceIdField,
    },
  });
};

const applyMovement = async (
  transaction,
  {
    batchId,
    actorUserId,
    quantity,
    stockBucket,
    movementType,
    sourceId,
    disposition,
    note,
    clock,
  }
) => {
  const amount = toScaledQuantity(quantity);
  if (amount <= 0n) {
    throw new StockServiceError("Quantity must be greater than zero", 400);
  }

  const batch = await readBatchState(transaction, batchId);
  const today = clock().toISOString().slice(0, 10);

  if (sourceId === undefined || BigInt(sourceId) <= 0n) {
    throw new StockServiceError(
      "A persisted source record is required for this stock movement",
      400
    );
  }
  await verifySourceRecord(transaction, {
    movementType,
    sourceId,
    batchId,
    quantity,
    disposition,
  });
  if (batch.status === "REMOVED") {
    throw conflict("Removed batches cannot receive stock movements");
  }

  if (
    (movementType === "SALE" ||
      (stockBucket === "SALEABLE" &&
        ["RECEIPT", "RETURN"].includes(movementType))) &&
    !batchCanBeSold(batch, today)
  ) {
    throw conflict(
      "Expired or inactive batches cannot be sold or receive saleable stock"
    );
  }

  const field = bucketFields[stockBucket];
  if (!field) {
    throw new StockServiceError("Invalid stock bucket", 400);
  }

  const current = toScaledQuantity(batch.batchStock[field]);
  const delta = movementType === "SALE" ? -amount : amount;
  const movement = await updateBalance(transaction, {
    batch,
    stockBucket,
    quantityBefore: current,
    quantityAfter: current + delta,
    actorUserId,
    movementType,
    sourceId,
    note,
    occurredAt: clock(),
  });

  return {
    movement,
    stockBucket,
    quantityBefore: fromScaledQuantity(current),
    quantityAfter: fromScaledQuantity(current + delta),
  };
};

export const createStockAdjustmentWithMovements = async (
  transaction,
  { actorUserId, reason, movements, clock = () => new Date() }
) => {
  if (movements.length === 0) {
    return null;
  }

  const now = clock();
  const adjustment = await transaction.stockAdjustment.create({
    data: {
      adjustmentNumber: `ADJ-${randomUUID()}`,
      reason,
      status: "APPROVED",
      createdByUserId: actorUserId,
      approvedByUserId: actorUserId,
      approvedAt: now,
    },
    select: { id: true },
  });

  for (const movement of movements) {
    const item = await transaction.stockAdjustmentItem.create({
      data: {
        stockAdjustmentId: adjustment.id,
        batchId: movement.batchId,
        stockBucket: movement.stockBucket,
        systemQuantity: movement.quantityBefore,
        countedQuantity: movement.quantityAfter,
        quantityDelta: movement.quantityDelta,
      },
      select: { id: true },
    });

    await transaction.stockMovement.create({
      data: {
        batchId: movement.batchId,
        movementType: "ADJUSTMENT",
        stockBucket: movement.stockBucket,
        quantityDelta: movement.quantityDelta,
        quantityBefore: movement.quantityBefore,
        quantityAfter: movement.quantityAfter,
        actorUserId,
        stockAdjustmentItemId: item.id,
        occurredAt: now,
        note: reason,
      },
    });
  }

  return adjustment;
};

export const postManualAdjustment = async (
  transaction,
  { actorUserId, reason, items, clock = () => new Date() }
) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new StockServiceError("At least one stock adjustment item is required", 400);
  }

  const itemKeys = items.map(
    ({ batchId, stockBucket }) => `${batchId}:${stockBucket}`
  );
  if (new Set(itemKeys).size !== itemKeys.length) {
    throw new StockServiceError(
      "A batch and stock bucket can appear only once in an adjustment",
      400
    );
  }

  const adjustment = await transaction.stockAdjustment.create({
    data: {
      adjustmentNumber: `ADJ-${randomUUID()}`,
      reason,
      status: "APPROVED",
      createdByUserId: actorUserId,
      approvedByUserId: actorUserId,
      approvedAt: clock(),
    },
    select: { id: true },
  });

  for (const item of items) {
    const field = bucketFields[item.stockBucket];
    if (!field) {
      throw new StockServiceError("Invalid stock bucket", 400);
    }

    const target = toScaledQuantity(item.countedQuantity);
    const batch = await readBatchState(transaction, BigInt(item.batchId));
    const current = toScaledQuantity(batch.batchStock[field]);
    const canSell = batchCanBeSold(batch, clock().toISOString().slice(0, 10));

    if (target < 0n) {
      throw new StockServiceError("Counted quantity cannot be negative", 400);
    }
    if (batch.status === "REMOVED" && target > current) {
      throw conflict("Removed batches cannot be returned to stock");
    }
    if (item.stockBucket === "SALEABLE" && !canSell && target > current) {
      throw conflict("Expired or inactive batches cannot receive saleable stock");
    }

    const delta = target - current;
    const adjustmentItem = await transaction.stockAdjustmentItem.create({
      data: {
        stockAdjustmentId: adjustment.id,
        batchId: batch.id,
        stockBucket: item.stockBucket,
        systemQuantity: fromScaledQuantity(current),
        countedQuantity: fromScaledQuantity(target),
        quantityDelta: fromScaledQuantity(delta),
      },
      select: { id: true },
    });

    if (delta !== 0n) {
      await updateBalance(transaction, {
        batch,
        stockBucket: item.stockBucket,
        quantityBefore: current,
        quantityAfter: target,
        actorUserId,
        movementType: "ADJUSTMENT",
        sourceId: adjustmentItem.id,
        note: reason,
        occurredAt: clock(),
      });
    }
  }

  return adjustment;
};

export const createStockService = (database = prisma, clock = () => new Date()) => ({
  recordSale(transaction, input) {
    return withStockErrors(() =>
      applyMovement(transaction, {
        ...input,
        batchId: BigInt(input.batchId),
        stockBucket: "SALEABLE",
        movementType: "SALE",
        clock,
      })
    );
  },

  async recordReceipt(transaction, input) {
    const batch = await readBatchState(transaction, BigInt(input.batchId));
    if (batch.status === "REMOVED") {
      throw conflict("Removed batches cannot receive stock");
    }

    const stockBucket = batchCanBeSold(batch, clock().toISOString().slice(0, 10))
      ? "SALEABLE"
      : "QUARANTINED";
    return withStockErrors(() =>
      applyMovement(transaction, {
        ...input,
        batchId: BigInt(input.batchId),
        stockBucket,
        movementType: "RECEIPT",
        clock,
      })
    );
  },

  async recordReturn(transaction, input) {
    const quantity = toScaledQuantity(input.quantity);
    if (
      quantity <= 0n ||
      input.sourceId === undefined ||
      BigInt(input.sourceId) <= 0n
    ) {
      throw new StockServiceError(
        "A positive quantity and persisted return item are required",
        400
      );
    }
    if (!["RESTOCK", "QUARANTINE", "DISCARD"].includes(input.disposition)) {
      throw new StockServiceError("Invalid return disposition", 400);
    }
    if (input.disposition === "DISCARD") {
      await verifySourceRecord(transaction, {
        movementType: "RETURN",
        sourceId: input.sourceId,
        batchId: BigInt(input.batchId),
        quantity: input.quantity,
        disposition: input.disposition,
      });
      await readBatchState(transaction, BigInt(input.batchId));
      return { movement: null, stockBucket: null };
    }

    const batch = await readBatchState(transaction, BigInt(input.batchId));
    if (batch.status === "REMOVED") {
      throw conflict("Removed batches cannot receive returned stock");
    }
    const saleable =
      input.disposition === "RESTOCK" &&
      batchCanBeSold(batch, clock().toISOString().slice(0, 10));

    return withStockErrors(() =>
      applyMovement(transaction, {
        ...input,
        batchId: BigInt(input.batchId),
        stockBucket: saleable ? "SALEABLE" : "QUARANTINED",
        movementType: "RETURN",
        clock,
      })
    );
  },

  createManualAdjustment(input) {
    return withStockErrors(() =>
      database.$transaction((transaction) =>
        postManualAdjustment(transaction, { ...input, clock })
      )
    );
  },
});

export default createStockService();
