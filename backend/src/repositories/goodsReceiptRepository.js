import { randomUUID } from "node:crypto";

import prisma from "../config/database.js";
import stockService from "../services/stockService.js";
import {
  completePurchaseOrderIfFullyReceived,
  lockPurchaseOrder,
} from "./purchaseOrderRepository.js";

const receiptSelect = {
  id: true,
  receiptNumber: true,
  purchaseOrderId: true,
  supplierDeliveryNumber: true,
  receivedByUserId: true,
  receivedAt: true,
  status: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
  receivedBy: { select: { id: true, displayName: true } },
  purchaseOrder: {
    select: {
      id: true,
      poNumber: true,
      status: true,
      supplier: { select: { id: true, supplierCode: true, name: true } },
    },
  },
  items: {
    select: {
      id: true,
      lineNumber: true,
      purchaseOrderItemId: true,
      medicineBatchId: true,
      receivedQuantity: true,
      damagedQuantity: true,
      actualUnitCost: true,
      purchaseOrderItem: {
        select: {
          orderedQuantity: true,
          medicine: { select: { id: true, code: true, name: true, baseUnit: true } },
        },
      },
      medicineBatch: {
        select: {
          id: true,
          batchNumber: true,
          manufacturedOn: true,
          expiryDate: true,
          status: true,
        },
      },
    },
    orderBy: { lineNumber: "asc" },
  },
};

const receiptListSelect = {
  id: true,
  receiptNumber: true,
  purchaseOrderId: true,
  supplierDeliveryNumber: true,
  receivedAt: true,
  status: true,
  createdAt: true,
  purchaseOrder: {
    select: {
      id: true,
      poNumber: true,
      status: true,
      supplier: { select: { supplierCode: true, name: true } },
    },
  },
  _count: { select: { items: true } },
};

const repositoryError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const dateOnly = (date) => date.toISOString().slice(0, 10);

const toMilliunits = (value) => {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, "0"));
};

const fromMilliunits = (value) => {
  const whole = value / 1000n;
  const fraction = String(value % 1000n)
    .padStart(3, "0")
    .replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : String(whole);
};

export const validateReceiptQuantities = (
  orderItems,
  previousReceipts,
  receiptItems
) => {
  const progress = new Map(
    orderItems.map((item) => [
      item.id.toString(),
      {
        ordered: toMilliunits(item.orderedQuantity),
        alreadyReceived: 0n,
        receiving: 0n,
      },
    ])
  );
  for (const receipt of previousReceipts) {
    const itemProgress = progress.get(receipt.purchaseOrderItemId.toString());
    if (itemProgress) {
      itemProgress.alreadyReceived = toMilliunits(
        receipt._sum.receivedQuantity ?? "0"
      );
    }
  }
  for (const item of receiptItems) {
    const itemProgress = progress.get(item.purchaseOrderItemId.toString());
    if (!itemProgress) {
      throw repositoryError(
        "Receipt contains an item that does not belong to its purchase order",
        409
      );
    }
    itemProgress.receiving += toMilliunits(item.receivedQuantity);
  }
  for (const itemProgress of progress.values()) {
    if (
      itemProgress.alreadyReceived + itemProgress.receiving >
      itemProgress.ordered
    ) {
      throw repositoryError(
        "Received quantity cannot exceed the purchase-order quantity",
        409
      );
    }
  }
};

export const createGoodsReceiptRepository = (
  database = prisma,
  stock = stockService,
  clock = () => new Date()
) => ({
  async list({ purchaseOrderId, status, skip, take }) {
    const where = {
      ...(purchaseOrderId && { purchaseOrderId }),
      ...(status && { status }),
    };
    const [items, total] = await Promise.all([
      database.goodsReceipt.findMany({
        where,
        select: receiptListSelect,
        orderBy: [{ receivedAt: "desc" }, { id: "desc" }],
        skip,
        take,
      }),
      database.goodsReceipt.count({ where }),
    ]);
    return { items, total };
  },

  findById(id) {
    return database.goodsReceipt.findUnique({
      where: { id },
      select: receiptSelect,
    });
  },

  async createDraft(input, actorUserId) {
    return database.$transaction(async (transaction) => {
      const purchaseOrderId = BigInt(input.purchaseOrderId);
      await lockPurchaseOrder(transaction, purchaseOrderId);
      const order = await transaction.purchaseOrder.findUnique({
        where: { id: purchaseOrderId },
        select: {
          id: true,
          status: true,
          items: {
            select: {
              id: true,
              medicineId: true,
              unitCost: true,
            },
          },
        },
      });
      if (!order) {
        throw repositoryError("Purchase order not found", 404);
      }
      if (order.status !== "APPROVED") {
        throw repositoryError(
          "Receipts can only be drafted against an approved purchase order",
          409
        );
      }

      const orderItems = new Map(
        order.items.map((item) => [item.id.toString(), item])
      );
      const resolvedLines = [];
      for (const [index, line] of input.items.entries()) {
        const orderItem = orderItems.get(line.purchaseOrderItemId);
        if (!orderItem) {
          throw repositoryError(
            "A receipt item does not belong to this purchase order",
            400
          );
        }
        const existingBatch = await transaction.medicineBatch.findUnique({
          where: {
            medicineId_batchNumber: {
              medicineId: orderItem.medicineId,
              batchNumber: line.batchNumber,
            },
          },
          select: {
            id: true,
            manufacturedOn: true,
            expiryDate: true,
            status: true,
          },
        });
        if (
          existingBatch &&
          (dateOnly(existingBatch.manufacturedOn) !== line.manufacturedOn ||
            dateOnly(existingBatch.expiryDate) !== line.expiryDate)
        ) {
          throw repositoryError(
            "The batch number already exists with different manufacturing or expiry dates",
            409
          );
        }
        if (existingBatch?.status === "REMOVED") {
          throw repositoryError("Removed batches cannot be received", 409);
        }

        const actualUnitCost = line.actualUnitCost ?? String(orderItem.unitCost);
        const batch =
          existingBatch ??
          (await transaction.medicineBatch.create({
            data: {
              medicineId: orderItem.medicineId,
              batchNumber: line.batchNumber,
              manufacturedOn: new Date(`${line.manufacturedOn}T00:00:00.000Z`),
              expiryDate: new Date(`${line.expiryDate}T00:00:00.000Z`),
              purchasePrice: actualUnitCost,
              createdByUserId: actorUserId,
            },
            select: { id: true },
          }));
        resolvedLines.push({
          lineNumber: index + 1,
          purchaseOrderItemId: BigInt(line.purchaseOrderItemId),
          medicineBatchId: batch.id,
          receivedQuantity: line.receivedQuantity,
          damagedQuantity: line.damagedQuantity ?? "0",
          actualUnitCost,
        });
      }

      const receipt = await transaction.goodsReceipt.create({
        data: {
          receiptNumber: `GRN-${randomUUID()}`,
          purchaseOrderId,
          supplierDeliveryNumber: input.supplierDeliveryNumber ?? null,
          receivedByUserId: actorUserId,
          ...(input.receivedAt && {
            receivedAt: new Date(`${input.receivedAt}T00:00:00.000Z`),
          }),
          status: "DRAFT",
          notes: input.notes ?? null,
          items: { create: resolvedLines },
        },
        select: { id: true },
      });
      return transaction.goodsReceipt.findUnique({
        where: { id: receipt.id },
        select: receiptSelect,
      });
    });
  },

  async confirm(id, actorUserId) {
    return database.$transaction(async (transaction) => {
      let receipt = await transaction.goodsReceipt.findUnique({
        where: { id },
        select: {
          id: true,
          purchaseOrderId: true,
          receivedAt: true,
          status: true,
          items: {
            select: {
              id: true,
              purchaseOrderItemId: true,
              medicineBatchId: true,
              receivedQuantity: true,
              damagedQuantity: true,
            },
          },
        },
      });
      if (!receipt) return null;

      await lockPurchaseOrder(transaction, receipt.purchaseOrderId);
      receipt = await transaction.goodsReceipt.findUnique({
        where: { id },
        select: {
          id: true,
          purchaseOrderId: true,
          receivedAt: true,
          status: true,
          items: {
            select: {
              id: true,
              purchaseOrderItemId: true,
              medicineBatchId: true,
              receivedQuantity: true,
              damagedQuantity: true,
            },
          },
        },
      });
      if (!receipt) return null;
      const order = await transaction.purchaseOrder.findUnique({
        where: { id: receipt.purchaseOrderId },
        select: {
          id: true,
          status: true,
          items: { select: { id: true, orderedQuantity: true } },
        },
      });
      if (receipt.status !== "DRAFT") {
        throw repositoryError("Only draft receipts can be confirmed", 409);
      }
      if (order?.status !== "APPROVED") {
        throw repositoryError(
          "The purchase order must remain approved to confirm a receipt",
          409
        );
      }

      const previousReceipts = await transaction.goodsReceiptItem.groupBy({
        by: ["purchaseOrderItemId"],
        where: {
          purchaseOrderItemId: { in: order.items.map((item) => item.id) },
          goodsReceipt: { status: "POSTED" },
        },
        _sum: { receivedQuantity: true },
      });
      validateReceiptQuantities(order.items, previousReceipts, receipt.items);

      for (const item of receipt.items) {
        const acceptedQuantity =
          toMilliunits(item.receivedQuantity) -
          toMilliunits(item.damagedQuantity);
        if (acceptedQuantity > 0n) {
          await stock.recordReceipt(transaction, {
            batchId: item.medicineBatchId,
            actorUserId,
            quantity: fromMilliunits(acceptedQuantity),
            sourceId: item.id,
            note: `Goods receipt ${id}`,
          });
        }
      }

      await transaction.goodsReceipt.update({
        where: { id },
        data: {
          status: "POSTED",
          receivedAt: receipt.receivedAt ?? clock(),
        },
      });
      await completePurchaseOrderIfFullyReceived(
        transaction,
        receipt.purchaseOrderId,
        actorUserId
      );

      return transaction.goodsReceipt.findUnique({
        where: { id },
        select: receiptSelect,
      });
    });
  },

  async cancel(id) {
    return database.$transaction(async (transaction) => {
      let receipt = await transaction.goodsReceipt.findUnique({
        where: { id },
        select: { id: true, purchaseOrderId: true, status: true },
      });
      if (!receipt) return null;
      await lockPurchaseOrder(transaction, receipt.purchaseOrderId);
      receipt = await transaction.goodsReceipt.findUnique({
        where: { id },
        select: { id: true, purchaseOrderId: true, status: true },
      });
      if (!receipt) return null;
      if (receipt.status !== "DRAFT") {
        throw repositoryError("Only draft receipts can be cancelled", 409);
      }
      await transaction.goodsReceipt.update({
        where: { id },
        data: { status: "CANCELLED" },
      });
      return transaction.goodsReceipt.findUnique({
        where: { id },
        select: receiptSelect,
      });
    });
  },
});

export default createGoodsReceiptRepository();
