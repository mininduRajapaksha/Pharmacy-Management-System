import prisma from "../config/database.js";

const movementSelect = {
  id: true,
  batchId: true,
  movementType: true,
  stockBucket: true,
  quantityDelta: true,
  quantityBefore: true,
  quantityAfter: true,
  occurredAt: true,
  note: true,
  goodsReceiptItemId: true,
  saleBatchAllocationId: true,
  salesReturnItemId: true,
  stockAdjustmentItemId: true,
  batch: {
    select: {
      id: true,
      batchNumber: true,
      medicine: { select: { id: true, code: true, name: true } },
    },
  },
  actor: { select: { id: true, displayName: true } },
  stockAdjustmentItem: {
    select: {
      stockAdjustment: {
        select: { id: true, adjustmentNumber: true, reason: true },
      },
    },
  },
};

const createStockRepository = (database = prisma) => ({
  async listMovements({ batchId, medicineId, movementType, skip, take }) {
    const where = {
      ...(batchId && { batchId: BigInt(batchId) }),
      ...(movementType && { movementType }),
      ...(medicineId && { batch: { medicineId: BigInt(medicineId) } }),
    };
    const [items, total] = await Promise.all([
      database.stockMovement.findMany({
        where,
        select: movementSelect,
        orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
        skip,
        take,
      }),
      database.stockMovement.count({ where }),
    ]);
    return { items, total };
  },

  findAdjustmentById(id) {
    return database.stockAdjustment.findUnique({
      where: { id },
      select: {
        id: true,
        adjustmentNumber: true,
        reason: true,
        status: true,
        approvedAt: true,
        createdAt: true,
        createdBy: { select: { id: true, displayName: true } },
        approvedBy: { select: { id: true, displayName: true } },
        items: {
          select: {
            id: true,
            batchId: true,
            stockBucket: true,
            systemQuantity: true,
            countedQuantity: true,
            quantityDelta: true,
            batch: {
              select: {
                batchNumber: true,
                medicine: { select: { id: true, code: true, name: true } },
              },
            },
            stockMovement: {
              select: {
                id: true,
                movementType: true,
                occurredAt: true,
                quantityDelta: true,
              },
            },
          },
          orderBy: { id: "asc" },
        },
      },
    });
  },
});

export default createStockRepository();
