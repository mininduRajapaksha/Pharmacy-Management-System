import { randomUUID } from "node:crypto";

import prisma from "../config/database.js";

const purchaseOrderSelect = {
  id: true,
  poNumber: true,
  supplierId: true,
  orderDate: true,
  expectedDate: true,
  status: true,
  currency: true,
  subtotal: true,
  taxAmount: true,
  totalAmount: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
  supplier: {
    select: {
      id: true,
      supplierCode: true,
      name: true,
      status: true,
    },
  },
  createdBy: { select: { id: true, displayName: true } },
  approvedBy: { select: { id: true, displayName: true } },
  items: {
    select: {
      id: true,
      lineNumber: true,
      medicineId: true,
      orderedQuantity: true,
      unitCost: true,
      taxRate: true,
      lineTotal: true,
      medicine: {
        select: {
          id: true,
          code: true,
          name: true,
          baseUnit: true,
        },
      },
    },
    orderBy: { lineNumber: "asc" },
  },
  statusHistory: {
    select: {
      id: true,
      fromStatus: true,
      toStatus: true,
      changedAt: true,
      note: true,
      changedBy: { select: { id: true, displayName: true } },
    },
    orderBy: [{ changedAt: "asc" }, { id: "asc" }],
  },
};

const purchaseOrderListSelect = {
  id: true,
  poNumber: true,
  supplierId: true,
  orderDate: true,
  expectedDate: true,
  status: true,
  currency: true,
  subtotal: true,
  taxAmount: true,
  totalAmount: true,
  createdAt: true,
  updatedAt: true,
  supplier: {
    select: { id: true, supplierCode: true, name: true, status: true },
  },
};

const repositoryError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export const lockPurchaseOrder = async (transaction, id) =>
  transaction.$queryRaw`SELECT id FROM purchase_orders WHERE id = ${id} FOR UPDATE`;

const requireActiveSupplier = async (transaction, supplierId) => {
  const supplier = await transaction.supplier.findUnique({
    where: { id: supplierId },
    select: { id: true, status: true },
  });
  if (!supplier) {
    throw repositoryError("Supplier not found", 404);
  }
  if (supplier.status !== "ACTIVE") {
    throw repositoryError("Inactive suppliers cannot be used for new purchase orders", 409);
  }
};

const requireActiveMedicines = async (transaction, items) => {
  const medicineIds = [...new Set(items.map((item) => String(item.medicineId)))].map(
    (id) => BigInt(id)
  );
  const medicines = await transaction.medicine.findMany({
    where: { id: { in: medicineIds }, isActive: true },
    select: { id: true },
  });
  if (medicines.length !== medicineIds.length) {
    throw repositoryError("One or more medicines do not exist or are inactive", 409);
  }
};

const createOrderItems = (items) =>
  items.map((item, index) => ({
    lineNumber: index + 1,
    medicineId: item.medicineId,
    orderedQuantity: item.orderedQuantity,
    unitCost: item.unitCost,
    taxRate: item.taxRate,
    lineTotal: item.lineTotal,
  }));

export const createPurchaseOrderRepository = (database = prisma) => ({
  async list({ supplierId, status, skip, take }) {
    const where = {
      ...(supplierId && { supplierId }),
      ...(status && { status }),
    };
    const [items, total] = await Promise.all([
      database.purchaseOrder.findMany({
        where,
        select: purchaseOrderListSelect,
        orderBy: [{ orderDate: "desc" }, { id: "desc" }],
        skip,
        take,
      }),
      database.purchaseOrder.count({ where }),
    ]);
    return { items, total };
  },

  findById(id) {
    return database.purchaseOrder.findUnique({
      where: { id },
      select: purchaseOrderSelect,
    });
  },

  async create(input, actorUserId) {
    return database.$transaction(async (transaction) => {
      await requireActiveSupplier(transaction, input.supplierId);
      await requireActiveMedicines(transaction, input.items);
      const order = await transaction.purchaseOrder.create({
        data: {
          poNumber: `PO-${randomUUID()}`,
          supplierId: input.supplierId,
          orderDate: new Date(`${input.orderDate}T00:00:00.000Z`),
          expectedDate: input.expectedDate
            ? new Date(`${input.expectedDate}T00:00:00.000Z`)
            : null,
          createdByUserId: actorUserId,
          currency: input.currency,
          subtotal: input.subtotal,
          taxAmount: input.taxAmount,
          totalAmount: input.totalAmount,
          notes: input.notes ?? null,
          items: { create: createOrderItems(input.items) },
        },
        select: { id: true, status: true },
      });
      await transaction.purchaseOrderStatusHistory.create({
        data: {
          purchaseOrderId: order.id,
          fromStatus: null,
          toStatus: order.status,
          changedByUserId: actorUserId,
          note: "Purchase order created",
        },
      });
      return transaction.purchaseOrder.findUnique({
        where: { id: order.id },
        select: purchaseOrderSelect,
      });
    });
  },

  async update(id, input) {
    return database.$transaction(async (transaction) => {
      await lockPurchaseOrder(transaction, id);
      const current = await transaction.purchaseOrder.findUnique({
        where: { id },
        select: { id: true, status: true },
      });
      if (!current) {
        return null;
      }
      if (current.status !== "DRAFT") {
        throw repositoryError("Only draft purchase orders can be edited", 409);
      }
      await requireActiveSupplier(transaction, input.supplierId);
      await requireActiveMedicines(transaction, input.items);

      await transaction.purchaseOrder.update({
        where: { id },
        data: {
          supplierId: input.supplierId,
          orderDate: new Date(`${input.orderDate}T00:00:00.000Z`),
          expectedDate: input.expectedDate
            ? new Date(`${input.expectedDate}T00:00:00.000Z`)
            : null,
          currency: input.currency,
          subtotal: input.subtotal,
          taxAmount: input.taxAmount,
          totalAmount: input.totalAmount,
          notes: input.notes ?? null,
        },
      });
      await transaction.purchaseOrderItem.deleteMany({
        where: { purchaseOrderId: id },
      });
      await transaction.purchaseOrderItem.createMany({
        data: createOrderItems(input.items).map((item) => ({
          ...item,
          purchaseOrderId: id,
        })),
      });
      return transaction.purchaseOrder.findUnique({
        where: { id },
        select: purchaseOrderSelect,
      });
    });
  },

  async transition(id, action, actorUserId, note) {
    return database.$transaction(async (transaction) => {
      await lockPurchaseOrder(transaction, id);
      const order = await transaction.purchaseOrder.findUnique({
        where: { id },
        select: {
          id: true,
          status: true,
          supplier: { select: { status: true } },
          _count: { select: { items: true, goodsReceipts: true } },
        },
      });
      if (!order) {
        return null;
      }

      const transitions = {
        submit: { from: ["DRAFT"], to: "PENDING", note: "Purchase order submitted" },
        approve: { from: ["PENDING"], to: "APPROVED", note: "Purchase order approved" },
        cancel: {
          from: ["DRAFT", "PENDING", "APPROVED"],
          to: "CANCELLED",
          note: "Purchase order cancelled",
        },
      };
      const transition = transitions[action];
      if (!transition || !transition.from.includes(order.status)) {
        throw repositoryError("Purchase order cannot make this status transition", 409);
      }
      if (action === "submit" || action === "approve") {
        if (order.supplier.status !== "ACTIVE") {
          throw repositoryError("Inactive suppliers cannot be used for new orders", 409);
        }
        if (order._count.items === 0) {
          throw repositoryError("Purchase order must contain at least one item", 409);
        }
      }
      if (action === "cancel" && order._count.goodsReceipts > 0) {
        const postedReceipts = await transaction.goodsReceipt.count({
          where: { purchaseOrderId: id, status: "POSTED" },
        });
        if (postedReceipts > 0) {
          throw repositoryError("Purchase orders with posted receipts cannot be cancelled", 409);
        }
      }

      const update = {
        status: transition.to,
        ...(action === "approve" && {
          approvedByUserId: actorUserId,
          approvedAt: new Date(),
        }),
      };
      await transaction.purchaseOrder.update({
        where: { id },
        data: update,
      });
      await transaction.purchaseOrderStatusHistory.create({
        data: {
          purchaseOrderId: id,
          fromStatus: order.status,
          toStatus: transition.to,
          changedByUserId: actorUserId,
          note: note || transition.note,
        },
      });
      return transaction.purchaseOrder.findUnique({
        where: { id },
        select: purchaseOrderSelect,
      });
    });
  },
});

export const completePurchaseOrderIfFullyReceived = async (
  transaction,
  purchaseOrderId,
  actorUserId
) => {
  await lockPurchaseOrder(transaction, purchaseOrderId);
  const order = await transaction.purchaseOrder.findUnique({
    where: { id: purchaseOrderId },
    select: {
      id: true,
      status: true,
      items: {
        select: { id: true, orderedQuantity: true },
      },
    },
  });
  if (!order || order.status !== "APPROVED" || order.items.length === 0) {
    return false;
  }

  const sums = await transaction.goodsReceiptItem.groupBy({
    by: ["purchaseOrderItemId"],
    where: {
      purchaseOrderItemId: { in: order.items.map((item) => item.id) },
      goodsReceipt: { status: "POSTED" },
    },
    _sum: { receivedQuantity: true },
  });
  const received = new Map(
    sums.map((sum) => [
      sum.purchaseOrderItemId.toString(),
      sum._sum.receivedQuantity ?? "0",
    ])
  );
  const allReceived = order.items.every(
    (item) =>
      toScaledQuantity(received.get(item.id.toString()) ?? "0", 1000n) >=
      toScaledQuantity(item.orderedQuantity, 1000n)
  );
  if (!allReceived) {
    return false;
  }

  await transaction.purchaseOrder.update({
    where: { id: purchaseOrderId },
    data: { status: "RECEIVED" },
  });
  await transaction.purchaseOrderStatusHistory.create({
    data: {
      purchaseOrderId,
      fromStatus: "APPROVED",
      toStatus: "RECEIVED",
      changedByUserId: actorUserId,
      note: "All ordered quantities have been received",
    },
  });
  return true;
};

const toScaledQuantity = (value, scale) => {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * scale + BigInt(fraction.padEnd(String(scale).length - 1, "0"));
};

export default createPurchaseOrderRepository();
