import assert from "node:assert/strict";
import test from "node:test";

import { createStockService } from "../../src/services/stockService.js";

const today = new Date("2026-12-26T00:00:00.000Z");

const buildBatch = ({
  status = "ACTIVE",
  expiryDate = "2027-06-01",
  saleable = "5.000",
  quarantined = "0.000",
  version = 3,
} = {}) => ({
  id: 10n,
  status,
  expiryDate: new Date(`${expiryDate}T00:00:00.000Z`),
  batchStock: {
    quantitySaleable: saleable,
    quantityQuarantined: quarantined,
    version,
  },
});

const createTransaction = (batch, sourceOverrides = {}) => {
  const state = {
    balanceUpdates: [],
    movements: [],
    adjustmentItems: [],
    adjustmentData: null,
  };
  const transaction = {
    medicineBatch: {
      findUnique: async () => batch,
    },
    batchStock: {
      updateMany: async (args) => {
        state.balanceUpdates.push(args);
        return { count: 1 };
      },
    },
    saleItemBatchAllocation: {
      findUnique: async () => ({
        batchId: 10n,
        quantity: "2.500",
        ...sourceOverrides.sale,
      }),
    },
    goodsReceiptItem: {
      findUnique: async () => ({
        medicineBatchId: 10n,
        receivedQuantity: "3.000",
        ...sourceOverrides.receipt,
      }),
    },
    salesReturnItem: {
      findUnique: async () => ({
        quantity: "1.000",
        disposition: "RESTOCK",
        saleItemBatchAllocation: { batchId: 10n },
        ...sourceOverrides.returnItem,
      }),
    },
    stockMovement: {
      create: async ({ data }) => {
        state.movements.push(data);
        return { id: BigInt(state.movements.length), ...data };
      },
    },
    stockAdjustment: {
      create: async ({ data }) => {
        state.adjustmentData = data;
        return { id: 40n };
      },
    },
    stockAdjustmentItem: {
      create: async ({ data }) => {
        state.adjustmentItems.push(data);
        return { id: BigInt(50 + state.adjustmentItems.length) };
      },
    },
  };
  return { transaction, state };
};

const createService = (database = {}) =>
  createStockService(database, () => today);

test("sale movement atomically deducts saleable quantity and records its source", async () => {
  const { transaction, state } = createTransaction(buildBatch());
  const result = await createService().recordSale(transaction, {
    batchId: "10",
    actorUserId: 7n,
    sourceId: 21n,
    quantity: "2.500",
  });

  assert.equal(result.quantityAfter, "2.5");
  assert.deepEqual(state.balanceUpdates[0].data, {
    quantitySaleable: { increment: "-2.5" },
    version: { increment: 1 },
  });
  assert.equal(state.movements[0].movementType, "SALE");
  assert.equal(state.movements[0].saleBatchAllocationId, 21n);
});

test("sale movement rejects expired stock before changing a balance", async () => {
  const { transaction, state } = createTransaction(
    buildBatch({ expiryDate: "2026-12-25" })
  );

  await assert.rejects(
    createService().recordSale(transaction, {
      batchId: "10",
      actorUserId: 7n,
      sourceId: 21n,
      quantity: "2.500",
    }),
    { statusCode: 409, message: /Expired or inactive/ }
  );
  assert.equal(state.balanceUpdates.length, 0);
  assert.equal(state.movements.length, 0);
});

test("expired receipt stock is routed to quarantine", async () => {
  const { transaction, state } = createTransaction(
    buildBatch({ expiryDate: "2026-12-25", saleable: "0" })
  );
  const result = await createService().recordReceipt(transaction, {
    batchId: "10",
    actorUserId: 7n,
    sourceId: 31n,
    quantity: "3.000",
  });

  assert.equal(result.stockBucket, "QUARANTINED");
  assert.equal(state.balanceUpdates[0].data.quantityQuarantined.increment, "3");
  assert.equal(state.movements[0].goodsReceiptItemId, 31n);
});

test("return movement validates its persisted return item and restocks eligible stock", async () => {
  const { transaction, state } = createTransaction(buildBatch());
  const result = await createService().recordReturn(transaction, {
    batchId: "10",
    actorUserId: 7n,
    sourceId: 41n,
    quantity: "1.000",
    disposition: "RESTOCK",
  });

  assert.equal(result.stockBucket, "SALEABLE");
  assert.equal(state.balanceUpdates[0].data.quantitySaleable.increment, "1");
  assert.equal(state.movements[0].salesReturnItemId, 41n);
});

test("manual adjustment writes reason, approval, stock item, and movement in one transaction", async () => {
  const { transaction, state } = createTransaction(buildBatch());
  const database = {
    $transaction: (callback) => callback(transaction),
  };
  const adjustment = await createService(database).createManualAdjustment({
    actorUserId: 7n,
    reason: "Physical count correction",
    items: [
      {
        batchId: "10",
        stockBucket: "SALEABLE",
        countedQuantity: "8.000",
      },
    ],
  });

  assert.equal(adjustment.id, 40n);
  assert.equal(state.adjustmentData.status, "APPROVED");
  assert.equal(state.adjustmentData.approvedByUserId, 7n);
  assert.equal(state.adjustmentItems[0].quantityDelta, "3");
  assert.equal(state.movements[0].stockAdjustmentItemId, 51n);
  assert.equal(state.movements[0].note, "Physical count correction");
});

test("concurrent stock version changes reject rather than overwrite a balance", async () => {
  const { transaction } = createTransaction(buildBatch());
  transaction.batchStock.updateMany = async () => ({ count: 0 });

  await assert.rejects(
    createService().recordSale(transaction, {
      batchId: "10",
      actorUserId: 7n,
      sourceId: 21n,
      quantity: "2.500",
    }),
    { statusCode: 409, message: /concurrently/ }
  );
});
