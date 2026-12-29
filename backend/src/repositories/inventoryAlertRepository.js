import prisma from "../config/database.js";

const alertSelect = {
  id: true,
  alertType: true,
  medicineId: true,
  batchId: true,
  dedupeKey: true,
  status: true,
  detectedAt: true,
  acknowledgedByUserId: true,
  acknowledgedAt: true,
  resolvedAt: true,
  medicine: {
    select: {
      id: true,
      code: true,
      name: true,
      baseUnit: true,
      reorderLevel: true,
    },
  },
  batch: {
    select: {
      id: true,
      batchNumber: true,
      expiryDate: true,
      status: true,
      batchStock: {
        select: {
          quantitySaleable: true,
          quantityQuarantined: true,
        },
      },
    },
  },
  acknowledgedBy: { select: { id: true, displayName: true } },
};

const alertListSelect = {
  ...alertSelect,
};

const toMilliunits = (value) => {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, "0"));
};

const dateAfterDays = (date, days) => {
  const result = new Date(`${date}T00:00:00.000Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
};

const activeAlertStatuses = ["OPEN", "ACKNOWLEDGED"];

export const shouldCreateLowStockAlert = (saleableQuantity, reorderLevel) => {
  const minimum = toMilliunits(reorderLevel);
  return minimum > 0n && toMilliunits(saleableQuantity) <= minimum;
};

export const createInventoryAlertRepository = (
  database = prisma,
  clock = () => new Date()
) => ({
  async list({ alertType, status, medicineId, skip, take }) {
    const where = {
      ...(alertType && { alertType }),
      ...(status && { status }),
      ...(medicineId && { medicineId }),
    };
    const [items, total] = await Promise.all([
      database.inventoryAlert.findMany({
        where,
        select: alertListSelect,
        orderBy: [{ detectedAt: "desc" }, { id: "desc" }],
        skip,
        take,
      }),
      database.inventoryAlert.count({ where }),
    ]);
    return { items, total };
  },

  findById(id) {
    return database.inventoryAlert.findUnique({
      where: { id },
      select: alertSelect,
    });
  },

  async updateMinimumStockLevel(medicineId, minimumStockLevel) {
    const result = await database.medicine.updateMany({
      where: { id: medicineId },
      data: { reorderLevel: minimumStockLevel },
    });
    if (result.count === 0) return null;
    return database.medicine.findUnique({
      where: { id: medicineId },
      select: {
        id: true,
        code: true,
        name: true,
        reorderLevel: true,
        updatedAt: true,
      },
    });
  },

  async scan({ expiryWithinDays, today }) {
    const throughDate = dateAfterDays(today, expiryWithinDays);
    const now = clock();

    return database.$transaction(async (transaction) => {
      const medicines = await transaction.medicine.findMany({
        where: { isActive: true },
        select: {
          id: true,
          reorderLevel: true,
          batches: {
            where: {
              status: "ACTIVE",
              expiryDate: {
                gte: new Date(`${today}T00:00:00.000Z`),
              },
            },
            select: {
              id: true,
              expiryDate: true,
              batchStock: { select: { quantitySaleable: true } },
            },
          },
        },
      });

      const activeKeys = new Set();
      let lowStockCount = 0;
      let approachingExpiryCount = 0;

      for (const medicine of medicines) {
        const saleable = medicine.batches.reduce(
          (total, batch) =>
            total + toMilliunits(batch.batchStock?.quantitySaleable ?? "0"),
          0n
        );
        const lowStockKey = `LOW_STOCK:${medicine.id}`;
        if (shouldCreateLowStockAlert(saleable, medicine.reorderLevel)) {
          activeKeys.add(lowStockKey);
          lowStockCount += 1;
          await ensureActiveAlert(transaction, {
            alertType: "LOW_STOCK",
            medicineId: medicine.id,
            batchId: null,
            dedupeKey: lowStockKey,
            now,
          });
        }

        for (const batch of medicine.batches) {
          if (
            batch.expiryDate.toISOString().slice(0, 10) > throughDate ||
            toMilliunits(batch.batchStock?.quantitySaleable ?? "0") <= 0n
          ) {
            continue;
          }
          const key = `APPROACHING_EXPIRY:${batch.id}`;
          activeKeys.add(key);
          approachingExpiryCount += 1;
          await ensureActiveAlert(transaction, {
            alertType: "APPROACHING_EXPIRY",
            medicineId: medicine.id,
            batchId: batch.id,
            dedupeKey: key,
            now,
          });
        }
      }

      const where = {
        alertType: { in: ["LOW_STOCK", "APPROACHING_EXPIRY"] },
        status: { in: activeAlertStatuses },
        ...(activeKeys.size > 0 && { dedupeKey: { notIn: [...activeKeys] } }),
      };
      const resolved = await transaction.inventoryAlert.updateMany({
        where,
        data: { status: "RESOLVED", resolvedAt: now },
      });

      return {
        expiryWithinDays,
        throughDate,
        lowStockCount,
        approachingExpiryCount,
        resolvedCount: resolved.count,
      };
    });
  },

  async acknowledge(id, userId) {
    const now = clock();
    const updated = await database.inventoryAlert.updateMany({
      where: { id, status: "OPEN" },
      data: {
        status: "ACKNOWLEDGED",
        acknowledgedByUserId: userId,
        acknowledgedAt: now,
      },
    });
    if (updated.count === 0) {
      const current = await database.inventoryAlert.findUnique({
        where: { id },
        select: { id: true, status: true },
      });
      if (!current || current.status !== "ACKNOWLEDGED") return current;
    }
    return database.inventoryAlert.findUnique({
      where: { id },
      select: alertSelect,
    });
  },

  async resolve(id) {
    const updated = await database.inventoryAlert.updateMany({
      where: { id, status: { in: activeAlertStatuses } },
      data: { status: "RESOLVED", resolvedAt: clock() },
    });
    if (updated.count === 0) {
      const current = await database.inventoryAlert.findUnique({
        where: { id },
        select: { id: true, status: true },
      });
      if (!current || current.status !== "RESOLVED") return current;
    }
    return database.inventoryAlert.findUnique({
      where: { id },
      select: alertSelect,
    });
  },
});

async function ensureActiveAlert(transaction, input) {
  const current = await transaction.inventoryAlert.upsert({
    where: { dedupeKey: input.dedupeKey },
    create: {
      alertType: input.alertType,
      medicineId: input.medicineId,
      batchId: input.batchId,
      dedupeKey: input.dedupeKey,
      status: "OPEN",
      detectedAt: input.now,
    },
    update: { dedupeKey: input.dedupeKey },
    select: { id: true, status: true },
  });
  if (current.status === "RESOLVED") {
    await transaction.inventoryAlert.updateMany({
      where: { id: current.id, status: "RESOLVED" },
      data: {
        status: "OPEN",
        detectedAt: input.now,
        acknowledgedByUserId: null,
        acknowledgedAt: null,
        resolvedAt: null,
      },
    });
  }
}

export default createInventoryAlertRepository();
