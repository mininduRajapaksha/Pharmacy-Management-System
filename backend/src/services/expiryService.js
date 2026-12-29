import { StockServiceError } from "./stockService.js";

const configuredDays = Number(process.env.EXPIRY_ALERT_DAYS || 90);
if (
  !Number.isInteger(configuredDays) ||
  configuredDays < 1 ||
  configuredDays > 3650
) {
  throw new Error("EXPIRY_ALERT_DAYS must be an integer between 1 and 3650");
}

const dateOnly = (value) => new Date(value).toISOString().slice(0, 10);
const toScaledQuantity = (value) => {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, "0"));
};
const fromScaledQuantity = (value) => {
  const whole = value / 1000n;
  const fraction = String(value % 1000n)
    .padStart(3, "0")
    .replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : String(whole);
};

const serializeBatch = (batch, today) => {
  const expiryDate = dateOnly(batch.expiryDate);
  const expired = batch.status === "EXPIRED" || expiryDate < today;
  const saleable = String(batch.batchStock?.quantitySaleable ?? "0");
  const quarantined = String(batch.batchStock?.quantityQuarantined ?? "0");
  const removal = batch.stockAdjustmentItems?.[0]?.stockAdjustment;
  const quantityOnHand = fromScaledQuantity(
    toScaledQuantity(saleable) + toScaledQuantity(quarantined)
  );

  return {
    id: String(batch.id),
    medicineId: String(batch.medicineId),
    batchNumber: batch.batchNumber,
    manufacturedOn: dateOnly(batch.manufacturedOn),
    expiryDate,
    purchasePrice: String(batch.purchasePrice),
    status:
      batch.status === "REMOVED" ? "REMOVED" : expired ? "EXPIRED" : "ACTIVE",
    storedStatus: batch.status,
    isExpired: expired,
    removedAt: removal?.createdAt?.toISOString() ?? null,
    removalReason:
      removal?.reason?.replace(/^Expired batch removal:\s*/, "") ?? null,
    quantitySaleable: saleable,
    quantityQuarantined: quarantined,
    quantityOnHand,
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

const paginate = (result, page, limit, today) => ({
  items: result.items.map((batch) => serializeBatch(batch, today)),
  pagination: {
    page,
    limit,
    total: result.total,
    totalPages: Math.ceil(result.total / limit),
  },
});

const mapError = (error) => {
  if (error?.code === "P2002") {
    return new StockServiceError(
      "The stock adjustment conflicts with an existing record",
      409
    );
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

export const createExpiryService = (
  repository,
  clock = () => new Date(),
  defaultThresholdDays = configuredDays
) => ({
  async listApproaching({ days, page, limit }) {
    const thresholdDays = days ?? defaultThresholdDays;
    const today = dateOnly(clock());
    const through = new Date(`${today}T00:00:00.000Z`);
    through.setUTCDate(through.getUTCDate() + thresholdDays);
    const result = await run(() =>
      repository.listApproaching({
        today,
        throughDate: dateOnly(through),
        skip: (page - 1) * limit,
        take: limit,
      })
    );

    return {
      thresholdDays,
      ...paginate(result, page, limit, today),
    };
  },

  async listExpired({ page, limit }) {
    const today = dateOnly(clock());
    const result = await run(() =>
      repository.listExpired({
        today,
        skip: (page - 1) * limit,
        take: limit,
      })
    );
    return paginate(result, page, limit, today);
  },

  async listRemoved({ page, limit }) {
    const today = dateOnly(clock());
    const result = await run(() =>
      repository.listRemoved({
        skip: (page - 1) * limit,
        take: limit,
      })
    );
    return paginate(result, page, limit, today);
  },

  async removeExpiredBatch(id, reason, actorUserId) {
    const today = dateOnly(clock());
    const batch = await run(() =>
      repository.removeExpiredBatch({
        id: BigInt(id),
        today,
        reason,
        actorUserId,
      })
    );
    if (!batch) {
      throw new StockServiceError("Batch not found", 404);
    }
    return serializeBatch(batch, today);
  },
});
