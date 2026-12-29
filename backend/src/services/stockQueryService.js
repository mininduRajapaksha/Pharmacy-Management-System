import { StockServiceError } from "./stockService.js";

const serializeMovement = (movement) => ({
  id: String(movement.id),
  batchId: String(movement.batchId),
  movementType: movement.movementType,
  stockBucket: movement.stockBucket,
  quantityDelta: String(movement.quantityDelta),
  quantityBefore: String(movement.quantityBefore),
  quantityAfter: String(movement.quantityAfter),
  occurredAt: movement.occurredAt.toISOString(),
  note: movement.note,
  source: {
    goodsReceiptItemId: movement.goodsReceiptItemId
      ? String(movement.goodsReceiptItemId)
      : null,
    saleBatchAllocationId: movement.saleBatchAllocationId
      ? String(movement.saleBatchAllocationId)
      : null,
    salesReturnItemId: movement.salesReturnItemId
      ? String(movement.salesReturnItemId)
      : null,
    stockAdjustmentItemId: movement.stockAdjustmentItemId
      ? String(movement.stockAdjustmentItemId)
      : null,
  },
  batch: {
    id: String(movement.batch.id),
    batchNumber: movement.batch.batchNumber,
    medicine: {
      id: String(movement.batch.medicine.id),
      code: movement.batch.medicine.code,
      name: movement.batch.medicine.name,
    },
  },
  actor: {
    id: String(movement.actor.id),
    displayName: movement.actor.displayName,
  },
  adjustment:
    movement.stockAdjustmentItem?.stockAdjustment
      ? {
          id: String(movement.stockAdjustmentItem.stockAdjustment.id),
          adjustmentNumber:
            movement.stockAdjustmentItem.stockAdjustment.adjustmentNumber,
          reason: movement.stockAdjustmentItem.stockAdjustment.reason,
        }
      : null,
});

const serializeAdjustment = (adjustment) => ({
  id: String(adjustment.id),
  adjustmentNumber: adjustment.adjustmentNumber,
  reason: adjustment.reason,
  status: adjustment.status,
  approvedAt: adjustment.approvedAt?.toISOString() ?? null,
  createdAt: adjustment.createdAt.toISOString(),
  createdBy: {
    id: String(adjustment.createdBy.id),
    displayName: adjustment.createdBy.displayName,
  },
  approvedBy: adjustment.approvedBy
    ? {
        id: String(adjustment.approvedBy.id),
        displayName: adjustment.approvedBy.displayName,
      }
    : null,
  items: adjustment.items.map((item) => ({
    id: String(item.id),
    batchId: String(item.batchId),
    stockBucket: item.stockBucket,
    systemQuantity: String(item.systemQuantity),
    countedQuantity: String(item.countedQuantity),
    quantityDelta: String(item.quantityDelta),
    batch: {
      batchNumber: item.batch.batchNumber,
      medicine: {
        id: String(item.batch.medicine.id),
        code: item.batch.medicine.code,
        name: item.batch.medicine.name,
      },
    },
    movement: item.stockMovement
      ? {
          id: String(item.stockMovement.id),
          movementType: item.stockMovement.movementType,
          quantityDelta: String(item.stockMovement.quantityDelta),
          occurredAt: item.stockMovement.occurredAt.toISOString(),
        }
      : null,
  })),
});

export const createStockQueryService = (repository) => ({
  async listMovements({ batchId, medicineId, movementType, page, limit }) {
    const result = await repository.listMovements({
      batchId,
      medicineId,
      movementType,
      skip: (page - 1) * limit,
      take: limit,
    });
    return {
      items: result.items.map(serializeMovement),
      pagination: {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      },
    };
  },

  async getAdjustment(id) {
    const adjustment = await repository.findAdjustmentById(BigInt(id));
    if (!adjustment) {
      throw new StockServiceError("Stock adjustment not found", 404);
    }
    return serializeAdjustment(adjustment);
  },
});
