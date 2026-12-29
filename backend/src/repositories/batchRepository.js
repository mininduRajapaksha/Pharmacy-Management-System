import prisma from "../config/database.js";
import { createStockAdjustmentWithMovements } from "../services/stockService.js";

const batchSelect = {
  id: true,
  medicineId: true,
  batchNumber: true,
  manufacturedOn: true,
  expiryDate: true,
  status: true,
  purchasePrice: true,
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
      version: true,
    },
  },
};

const quantityScale = 1000n;

const toScaledQuantity = (value) => {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * quantityScale + BigInt(fraction.padEnd(3, "0"));
};

const fromScaledQuantity = (value) => {
  const sign = value < 0n ? "-" : "";
  const absolute = value < 0n ? -value : value;
  const whole = absolute / quantityScale;
  const fraction = String(absolute % quantityScale)
    .padStart(3, "0")
    .replace(/0+$/, "");

  return `${sign}${whole}${fraction ? `.${fraction}` : ""}`;
};

const stockConflict = () => {
  const error = new Error("Batch stock changed or conflicts with its current status");
  error.code = "BATCH_STOCK_CONFLICT";
  return error;
};

const makeMovement = (stockBucket, before, after) => ({
  stockBucket,
  quantityBefore: fromScaledQuantity(before),
  quantityAfter: fromScaledQuantity(after),
  quantityDelta: fromScaledQuantity(after - before),
});

const conflictIfNotOne = (result) => {
  if (result.count !== 1) {
    throw stockConflict();
  }
};

const dateOnly = (date) => date.toISOString().slice(0, 10);

const createBatchRepository = (database = prisma) => ({
  async findMedicineById(id) {
    return database.medicine.findUnique({
      where: { id },
      select: { id: true },
    });
  },

  async listBatches({ where, skip, take }) {
    const filters = {};

    if (where.medicineId) {
      filters.medicineId = where.medicineId;
    }

    if (where.search) {
      filters.OR = [
        { batchNumber: { contains: where.search } },
        { medicine: { name: { contains: where.search } } },
        { medicine: { code: { contains: where.search } } },
      ];
    }

    const [items, total] = await Promise.all([
      database.medicineBatch.findMany({
        where: filters,
        select: batchSelect,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip,
        take,
      }),
      database.medicineBatch.count({ where: filters }),
    ]);

    return { items, total };
  },

  async findBatchById(id) {
    return database.medicineBatch.findUnique({
      where: { id },
      select: batchSelect,
    });
  },

  async createBatch(input) {
    return database.$transaction(async (transaction) => {
      const quantity = toScaledQuantity(input.quantity);
      const initialSaleable =
        input.stockBucket === "SALEABLE" ? input.quantity : "0";
      const initialQuarantined =
        input.stockBucket === "QUARANTINED" ? input.quantity : "0";

      const batch = await transaction.medicineBatch.create({
        data: {
          medicineId: input.medicineId,
          batchNumber: input.batchNumber,
          manufacturedOn: input.manufacturedOn,
          expiryDate: input.expiryDate,
          purchasePrice: input.purchasePrice,
          createdByUserId: input.createdByUserId,
          status: input.status,
          batchStock: {
            create: {
              quantitySaleable: initialSaleable,
              quantityQuarantined: initialQuarantined,
            },
          },
        },
        select: { id: true },
      });

      await createStockAdjustmentWithMovements(transaction, {
        actorUserId: input.createdByUserId,
        reason: "Opening quantity recorded during batch registration",
        movements:
          quantity > 0n
            ? [
                {
                  batchId: batch.id,
                  ...makeMovement(
                    input.stockBucket,
                    0n,
                    quantity
                  ),
                },
              ]
            : [],
      });

      return transaction.medicineBatch.findUnique({
        where: { id: batch.id },
        select: batchSelect,
      });
    });
  },

  async updateBatch(id, input) {
    return database.$transaction(async (transaction) => {
      const existing = await transaction.medicineBatch.findUnique({
        where: { id },
        select: {
          ...batchSelect,
          batchStock: {
            select: {
              quantitySaleable: true,
              quantityQuarantined: true,
              version: true,
            },
          },
        },
      });

      if (!existing) {
        return null;
      }

      const stock =
        existing.batchStock ||
        (await transaction.batchStock.create({
          data: {
            batchId: id,
            quantitySaleable: "0",
            quantityQuarantined: "0",
          },
          select: {
            quantitySaleable: true,
            quantityQuarantined: true,
            version: true,
          },
        }));
      const currentSaleable = toScaledQuantity(stock.quantitySaleable);
      const currentQuarantined = toScaledQuantity(stock.quantityQuarantined);
      const currentTotal = currentSaleable + currentQuarantined;
      const targetTotal =
        input.quantity === undefined
          ? currentTotal
          : toScaledQuantity(input.quantity);
      const nextExpiryDate = input.expiryDate || existing.expiryDate;
      const expired =
        dateOnly(nextExpiryDate) < input.today;
      const nextStatus =
        existing.status === "ACTIVE" && expired
          ? "EXPIRED"
          : existing.status;

      if (
        existing.status === "REMOVED" &&
        input.quantity !== undefined &&
        targetTotal > currentTotal
      ) {
        throw stockConflict();
      }

      let nextSaleable = 0n;
      let nextQuarantined = targetTotal;

      if (nextStatus === "ACTIVE") {
        if (targetTotal < currentQuarantined) {
          throw stockConflict();
        }
        nextSaleable = targetTotal - currentQuarantined;
        nextQuarantined = currentQuarantined;
      }

      const saleableChanged = nextSaleable !== currentSaleable;
      const quarantinedChanged = nextQuarantined !== currentQuarantined;
      const stockChanged = saleableChanged || quarantinedChanged;
      const updateResult = await transaction.medicineBatch.updateMany({
        where: { id, updatedAt: existing.updatedAt },
        data: {
          ...(input.batchNumber !== undefined && {
            batchNumber: input.batchNumber,
          }),
          ...(input.manufacturedOn !== undefined && {
            manufacturedOn: input.manufacturedOn,
          }),
          ...(input.expiryDate !== undefined && {
            expiryDate: input.expiryDate,
          }),
          ...(input.purchasePrice !== undefined && {
            purchasePrice: input.purchasePrice,
          }),
          ...(nextStatus !== existing.status && { status: nextStatus }),
        },
      });
      conflictIfNotOne(updateResult);

      if (stockChanged) {
        const stockResult = await transaction.batchStock.updateMany({
          where: { batchId: id, version: stock.version },
          data: {
            quantitySaleable: fromScaledQuantity(nextSaleable),
            quantityQuarantined: fromScaledQuantity(nextQuarantined),
            version: { increment: 1 },
          },
        });
        conflictIfNotOne(stockResult);
      }

      await createStockAdjustmentWithMovements(transaction, {
        actorUserId: input.actorUserId,
        reason: "Batch quantity or expiry update",
        movements: [
          ...(saleableChanged
            ? [
                {
                  batchId: id,
                  ...makeMovement("SALEABLE", currentSaleable, nextSaleable),
                },
              ]
            : []),
          ...(quarantinedChanged
            ? [
                {
                  batchId: id,
                  ...makeMovement("QUARANTINED", currentQuarantined, nextQuarantined),
                },
              ]
            : []),
        ],
      });

      return transaction.medicineBatch.findUnique({
        where: { id },
        select: batchSelect,
      });
    });
  },
});

export default createBatchRepository();
