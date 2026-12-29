import prisma from "../config/database.js";
import { postManualAdjustment } from "../services/stockService.js";

const expiryBatchSelect = {
  id: true,
  medicineId: true,
  batchNumber: true,
  manufacturedOn: true,
  expiryDate: true,
  purchasePrice: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  medicine: {
    select: {
      id: true,
      code: true,
      name: true,
      baseUnit: true,
    },
  },
  batchStock: {
    select: {
      quantitySaleable: true,
      quantityQuarantined: true,
    },
  },
  stockAdjustmentItems: {
    where: {
      stockAdjustment: {
        reason: { startsWith: "Expired batch removal:" },
      },
    },
    select: {
      stockAdjustment: {
        select: { reason: true, createdAt: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 1,
  },
};

const createExpiryRepository = (database = prisma) => ({
  async listApproaching({ today, throughDate, skip, take }) {
    const where = {
      status: "ACTIVE",
      expiryDate: {
        gte: new Date(`${today}T00:00:00.000Z`),
        lte: new Date(`${throughDate}T00:00:00.000Z`),
      },
      batchStock: {
        is: {
          OR: [
            { quantitySaleable: { gt: "0" } },
            { quantityQuarantined: { gt: "0" } },
          ],
        },
      },
    };

    const [items, total] = await Promise.all([
      database.medicineBatch.findMany({
        where,
        select: expiryBatchSelect,
        orderBy: [{ expiryDate: "asc" }, { id: "asc" }],
        skip,
        take,
      }),
      database.medicineBatch.count({ where }),
    ]);

    return { items, total };
  },

  async listExpired({ today, skip, take }) {
    const where = {
      status: { not: "REMOVED" },
      OR: [
        { expiryDate: { lt: new Date(`${today}T00:00:00.000Z`) } },
        { status: "EXPIRED" },
      ],
    };

    const [items, total] = await Promise.all([
      database.medicineBatch.findMany({
        where,
        select: expiryBatchSelect,
        orderBy: [{ expiryDate: "asc" }, { id: "asc" }],
        skip,
        take,
      }),
      database.medicineBatch.count({ where }),
    ]);

    return { items, total };
  },

  async listRemoved({ skip, take }) {
    const where = { status: "REMOVED" };
    const [items, total] = await Promise.all([
      database.medicineBatch.findMany({
        where,
        select: expiryBatchSelect,
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        skip,
        take,
      }),
      database.medicineBatch.count({ where }),
    ]);

    return { items, total };
  },

  async removeExpiredBatch({ id, today, reason, actorUserId }) {
    return database.$transaction(async (transaction) => {
      const batch = await transaction.medicineBatch.findUnique({
        where: { id },
        select: {
          id: true,
          status: true,
          expiryDate: true,
          updatedAt: true,
          batchStock: {
            select: {
              quantitySaleable: true,
              quantityQuarantined: true,
            },
          },
        },
      });

      if (!batch) {
        return null;
      }
      if (batch.status === "REMOVED") {
        const error = new Error("Batch has already been removed");
        error.statusCode = 409;
        throw error;
      }
      const isExpired =
        batch.status === "EXPIRED" ||
        batch.expiryDate.toISOString().slice(0, 10) < today;
      if (!isExpired) {
        const error = new Error(
          "Only expired batches can be removed through this endpoint"
        );
        error.statusCode = 409;
        throw error;
      }

      await postManualAdjustment(transaction, {
        actorUserId,
        reason: `Expired batch removal: ${reason}`,
        items: [
          {
            batchId: String(id),
            stockBucket: "SALEABLE",
            countedQuantity: "0",
          },
          {
            batchId: String(id),
            stockBucket: "QUARANTINED",
            countedQuantity: "0",
          },
        ],
      });

      const result = await transaction.medicineBatch.updateMany({
        where: { id, status: { not: "REMOVED" }, updatedAt: batch.updatedAt },
        data: { status: "REMOVED" },
      });
      if (result.count !== 1) {
        const error = new Error("Batch changed concurrently; reload and try again");
        error.statusCode = 409;
        throw error;
      }

      return transaction.medicineBatch.findUnique({
        where: { id },
        select: expiryBatchSelect,
      });
    });
  },
});

export default createExpiryRepository();
