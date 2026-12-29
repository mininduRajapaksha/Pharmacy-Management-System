import { StockServiceError } from "./stockService.js";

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

const addQuantities = (first, second) =>
  fromScaledQuantity(toScaledQuantity(first) + toScaledQuantity(second));

const getAvailability = (available, reorderLevel) => {
  const availableQuantity = toScaledQuantity(available);
  if (availableQuantity <= 0n) {
    return "out_of_stock";
  }
  if (
    toScaledQuantity(reorderLevel) > 0n &&
    availableQuantity <= toScaledQuantity(reorderLevel)
  ) {
    return "low_stock";
  }
  return "in_stock";
};

const dateOnly = (value) => new Date(value).toISOString().slice(0, 10);

const serializeMedicine = (medicine) => ({
  id: String(medicine.id),
  code: medicine.code,
  name: medicine.name,
  category: medicine.category,
  genericName: medicine.genericName,
  baseUnit: medicine.baseUnit,
  sellingPrice: String(medicine.sellingPrice),
  reorderLevel: String(medicine.reorderLevel),
  isActive: Boolean(medicine.isActive),
  quantityOnHand: String(medicine.quantityOnHand),
  quantityAvailable: String(medicine.quantityAvailable),
  quantityQuarantined: String(medicine.quantityQuarantined),
  availability: getAvailability(
    medicine.quantityAvailable,
    medicine.reorderLevel
  ),
});

const serializeBatch = (batch, today) => {
  const saleable = String(batch.batchStock?.quantitySaleable ?? "0");
  const quarantined = String(batch.batchStock?.quantityQuarantined ?? "0");
  const expired =
    batch.status === "EXPIRED" || dateOnly(batch.expiryDate) < today;
  const isSaleable =
    batch.status === "ACTIVE" && dateOnly(batch.expiryDate) >= today;
  const quantityAvailable = isSaleable ? saleable : "0";
  const quantityOnHand =
    batch.status === "REMOVED" ? "0" : addQuantities(saleable, quarantined);

  return {
    id: String(batch.id),
    medicineId: String(batch.medicineId),
    batchNumber: batch.batchNumber,
    manufacturedOn: dateOnly(batch.manufacturedOn),
    expiryDate: dateOnly(batch.expiryDate),
    purchasePrice: String(batch.purchasePrice),
    status:
      batch.status === "ACTIVE" && expired ? "EXPIRED" : batch.status,
    storedStatus: batch.status,
    quantityOnHand,
    quantityAvailable,
    quantityQuarantined: batch.status === "REMOVED" ? "0" : quarantined,
    availability: getAvailability(
      quantityAvailable,
      batch.medicine.reorderLevel
    ),
    medicine: {
      id: String(batch.medicine.id),
      code: batch.medicine.code,
      name: batch.medicine.name,
      baseUnit: batch.medicine.baseUnit,
    },
    updatedAt: batch.updatedAt.toISOString(),
  };
};

const paginate = (result, page, limit, serialize) => ({
  items: result.items.map(serialize),
  pagination: {
    page,
    limit,
    total: result.total,
    totalPages: Math.ceil(result.total / limit),
  },
});

export const createInventoryService = (repository, clock = () => new Date()) => ({
  async listMedicines({ medicineId, search, availability, page, limit }) {
    const today = dateOnly(clock());
    const result = await repository.listMedicines({
      medicineId: medicineId ? BigInt(medicineId) : null,
      search: search || null,
      availability: availability || null,
      today,
      skip: (page - 1) * limit,
      take: limit,
    });
    return paginate(result, page, limit, serializeMedicine);
  },

  async getMedicineInventory(id) {
    const result = await this.listMedicines({
      medicineId: id,
      page: 1,
      limit: 1,
    });
    if (result.items.length === 0) {
      throw new StockServiceError("Medicine not found", 404);
    }
    return result.items[0];
  },

  async listBatches({ medicineId, search, availability, page, limit }) {
    const today = dateOnly(clock());
    const result = await repository.listBatches({
      medicineId,
      search,
      availability,
      today,
      skip: (page - 1) * limit,
      take: limit,
    });
    return paginate(result, page, limit, (batch) => serializeBatch(batch, today));
  },

  async getBatchInventory(id) {
    const batch = await repository.findBatchById(BigInt(id));
    if (!batch) {
      throw new StockServiceError("Batch not found", 404);
    }
    return serializeBatch(batch, dateOnly(clock()));
  },
});
