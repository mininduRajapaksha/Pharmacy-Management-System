import { apiRequest } from "./apiClient";

const PAGE_SIZE = 100;
const EXPIRY_DAYS_KEY = "medipharm.expiry-alert-days";

const titleCase = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/(^|_)([a-z])/g, (_, separator, letter) =>
      `${separator ? " " : ""}${letter.toUpperCase()}`
    );

const statusLabel = (value) => {
  const labels = {
    ACTIVE: "Active",
    EXPIRED: "Expired",
    REMOVED: "Removed",
    DRAFT: "Draft",
    PENDING: "Pending",
    APPROVED: "Approved",
    RECEIVED: "Received",
    CANCELLED: "Cancelled",
    POSTED: "Confirmed",
    OPEN: "Open",
    ACKNOWLEDGED: "Acknowledged",
    RESOLVED: "Resolved",
  };
  return labels[value] || titleCase(value);
};

async function listAll(path) {
  const separator = path.includes("?") ? "&" : "?";
  const first = await apiRequest(`${path}${separator}page=1&limit=${PAGE_SIZE}`);
  const items = [...(first.items || [])];
  const totalPages = first.pagination?.totalPages || 1;

  for (let page = 2; page <= totalPages; page += 1) {
    const result = await apiRequest(
      `${path}${separator}page=${page}&limit=${PAGE_SIZE}`
    );
    items.push(...(result.items || []));
  }
  return items;
}

const getExpiryDays = () => {
  const parsed = Number(window.localStorage.getItem(EXPIRY_DAYS_KEY));
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 365
    ? parsed
    : 30;
};

const toLocalTimestamp = (value) =>
  value ? value.slice(0, 16).replace("T", " ") : "";

const mapOrderStatus = (order, receivedByItem) => {
  if (order.status === "APPROVED") {
    const received = order.items.reduce(
      (total, item) => total + (receivedByItem.get(item.id) || 0),
      0
    );
    const ordered = order.items.reduce(
      (total, item) => total + Number(item.orderedQuantity),
      0
    );
    if (received > 0 && received < ordered) return "Partially Received";
  }
  return statusLabel(order.status);
};

export async function loadInventoryWorkspace({ scanAlerts = false } = {}) {
  const expiryAlertDays = getExpiryDays();
  const [medicineRows, batchRows, supplierRows, orderHeaders, receiptHeaders, movementRows] =
    await Promise.all([
      listAll("/inventory"),
      listAll("/batches"),
      listAll("/suppliers"),
      listAll("/purchase-orders"),
      listAll("/goods-receipts?status=POSTED"),
      listAll("/stock/movements"),
    ]);

  if (scanAlerts) {
    await apiRequest(
      `/alerts/scan?expiryWithinDays=${expiryAlertDays}`,
      { method: "POST" }
    );
  }

  const [orders, receipts, alerts] = await Promise.all([
    Promise.all(
      orderHeaders.map(({ id }) => apiRequest(`/purchase-orders/${id}`))
    ),
    Promise.all(
      receiptHeaders.map(({ id }) => apiRequest(`/goods-receipts/${id}`))
    ),
    scanAlerts
      ? Promise.all([
          listAll("/alerts?status=OPEN"),
          listAll("/alerts?status=ACKNOWLEDGED"),
        ]).then(([openAlerts, acknowledgedAlerts]) => [
          ...openAlerts,
          ...acknowledgedAlerts,
        ])
      : Promise.resolve([]),
  ]);

  const receivedByItem = new Map();
  const supplierByBatchId = new Map();
  for (const receipt of receipts) {
    for (const item of receipt.items || []) {
      receivedByItem.set(
        item.purchaseOrderItemId,
        (receivedByItem.get(item.purchaseOrderItemId) || 0) +
          Number(item.receivedQuantity)
      );
      if (receipt.purchaseOrder?.supplier?.name && item.medicineBatchId) {
        supplierByBatchId.set(item.medicineBatchId, receipt.purchaseOrder.supplier.name);
      }
    }
  }

  const medicines = medicineRows.map((medicine) => {
    const latestBatch = batchRows.find(
      (batch) => batch.medicineId === medicine.id
    );
    return {
      id: medicine.id,
      databaseId: medicine.id,
      code: medicine.code,
      name: medicine.name,
      category: medicine.category || "Uncategorized",
      minimum: Number(medicine.reorderLevel),
      purchasePrice: Number(latestBatch?.purchasePrice || 0),
      sellingPrice: Number(medicine.sellingPrice || 0),
      quantityAvailable: Number(medicine.quantityAvailable),
      status: medicine.isActive === false ? "Inactive" : "Active",
    };
  });

  const batches = batchRows.map((batch) => ({
    databaseId: batch.id,
    number: batch.batchNumber,
    medicineId: batch.medicineId,
    medicineCode: batch.medicine.code,
    medicine: batch.medicine.name,
    supplier: supplierByBatchId.get(batch.id) || "",
    manufactured: batch.manufacturedOn,
    expiry: batch.expiryDate,
    purchasePrice: Number(batch.purchasePrice),
    sellingPrice:
      medicines.find((medicine) => medicine.databaseId === batch.medicineId)
        ?.sellingPrice || 0,
    quantity: Number(batch.quantity),
    saleableQuantity: Number(batch.quantitySaleable),
    quarantinedQuantity: Number(batch.quantityQuarantined),
    status: statusLabel(batch.status),
  }));

  const mappedOrders = orders.map((order) => ({
    databaseId: order.id,
    number: order.poNumber,
    supplierId: order.supplierId,
    supplier: order.supplier?.name || "",
    date: order.orderDate,
    expectedDate: order.expectedDate || "",
    notes: order.notes || "",
    totalAmount: Number(order.totalAmount),
    items: (order.items || []).map((item) => ({
      databaseId: item.id,
      medicineId: item.medicineId,
      medicineCode: item.medicine.code,
      medicine: item.medicine.name,
      ordered: Number(item.orderedQuantity),
      received: receivedByItem.get(item.id) || 0,
      unitPrice: Number(item.unitCost),
      taxRate: Number(item.taxRate),
    })),
    status: mapOrderStatus(order, receivedByItem),
  }));

  const mappedReceipts = receipts.map((receipt) => ({
    databaseId: receipt.id,
    receiptNumber: receipt.receiptNumber,
    orderNumber: receipt.purchaseOrder?.poNumber || "",
    supplier: receipt.purchaseOrder?.supplier?.name || "",
    date: receipt.receivedAt?.slice(0, 10) || "",
    acceptedQuantity: (receipt.items || []).reduce(
      (total, item) =>
        total +
        Number(item.receivedQuantity) -
        Number(item.damagedQuantity || 0),
      0
    ),
    damagedQuantity: (receipt.items || []).reduce(
      (total, item) => total + Number(item.damagedQuantity || 0),
      0
    ),
    notes: receipt.notes || "",
    status: statusLabel(receipt.status),
    items: receipt.items || [],
  }));

  return {
    medicines,
    batches,
    suppliers: supplierRows.map((supplier) => ({
      id: supplier.supplierCode,
      databaseId: supplier.id,
      name: supplier.name,
      contact: supplier.contactName || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || "",
      registrationNumber: supplier.registrationNumber || "",
      status: statusLabel(supplier.status),
    })),
    orders: mappedOrders,
    receipts: mappedReceipts,
    movements: movementRows.map((movement) => ({
      transaction: `TXN-${movement.id}`,
      date: toLocalTimestamp(movement.occurredAt),
      medicineCode: movement.batch.medicine.code,
      medicine: movement.batch.medicine.name,
      batch: movement.batch.batchNumber,
      type: titleCase(movement.movementType),
      change: Number(movement.quantityDelta),
      quantity: Number(movement.quantityAfter),
      reason: movement.adjustment?.reason || movement.note || "",
      employee: movement.actor?.displayName || "",
    })),
    alerts: alerts.map((alert) => ({
      databaseId: alert.id,
      medicineId: alert.medicineId,
      medicine: alert.medicine.name,
      code: alert.medicine.code,
      batch: alert.batch?.batchNumber || "",
      expiry: alert.batch?.expiryDate?.slice(0, 10) || "",
      quantity: Number(
        alert.batch?.batchStock?.quantitySaleable ||
          medicineRows.find((medicine) => medicine.id === alert.medicineId)
            ?.quantityAvailable ||
          0
      ),
      minimum: Number(alert.medicine.reorderLevel),
      type: alert.alertType,
      status: statusLabel(alert.status),
    })),
    settings: { expiryAlertDays },
  };
}

export function persistExpiryAlertDays(days) {
  window.localStorage.setItem(EXPIRY_DAYS_KEY, String(days));
}

export const inventoryApi = {
  request: apiRequest,
};
