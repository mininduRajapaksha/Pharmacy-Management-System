import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { test } from "node:test";

import { createSalesReturnRouter } from "./salesReturnRoutes.js";

const ACTOR_ID = "9";

async function withApi(router, callback) {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.user = { id: ACTOR_ID };
    next();
  });
  app.use("/api/v1/sales", router);
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Internal server error",
    });
  });
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  try {
    return await callback(`http://127.0.0.1:${address.port}/api/v1/sales`);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve()))
    );
  }
}

function makeAllocation(overrides = {}) {
  return {
    id: 55n,
    batchId: 21n,
    quantity: "5.000",
    salesReturnItems: [],
    batch: {
      batchNumber: "BATCH-001",
      expiryDate: new Date("2027-06-01T00:00:00.000Z"),
    },
    ...overrides,
  };
}

test("returns eligible quantities for a completed sale", async () => {
  const prisma = {
    sale: {
      findFirst: async () => ({
        id: 41n,
        saleNumber: "TXN-2026-TEST",
        status: "COMPLETED",
        items: [
          {
            id: 61n,
            medicineId: 12n,
            medicineCodeSnapshot: "PCM-500",
            medicineNameSnapshot: "Paracetamol",
            quantity: "5.000",
            batchAllocations: [makeAllocation()],
          },
        ],
      }),
    },
  };
  const result = await withApi(
    createSalesReturnRouter(prisma),
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/41/return-eligibility`);
      return { status: response.status, body: await response.json() };
    }
  );
  assert.equal(result.status, 200);
  assert.equal(result.body.data.items[0].allocations[0].availableReturnQuantity, "5.000");
});

test("creates a pending return request with calculated refund amount", async () => {
  let createArgs;
  const tx = {
    sale: {
      findFirst: async () => ({
        id: 41n,
        status: "COMPLETED",
        items: [
          {
            id: 61n,
            quantity: "5.000",
            lineTotal: "50.00",
            batchAllocations: [
              {
                id: 55n,
                quantity: "5.000",
                salesReturnItems: [],
              },
            ],
          },
        ],
      }),
    },
    salesReturn: {
      create: async (args) => {
        createArgs = args;
        return {
          id: 71n,
          returnNumber: args.data.returnNumber,
          saleId: 41n,
          status: "PENDING",
          reason: args.data.reason,
          requestedByUserId: 9n,
          processedByUserId: null,
          requestedAt: new Date("2026-12-30T10:00:00.000Z"),
          processedAt: null,
          sale: { saleNumber: "TXN-2026-TEST" },
          items: args.data.items.create.map((item, index) => ({
            id: BigInt(index + 1),
            ...item,
            saleItemBatchAllocation: {
              batchId: 21n,
              batch: { batchNumber: "BATCH-001" },
              saleItem: {
                medicineId: 12n,
                medicineCodeSnapshot: "PCM-500",
                medicineNameSnapshot: "Paracetamol",
              },
            },
          })),
          refunds: [],
        };
      },
    },
  };
  const prisma = { $transaction: async (callback) => callback(tx) };
  const result = await withApi(
    createSalesReturnRouter(prisma),
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/41/returns`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          reason: "Damaged packaging",
          items: [
            {
              allocationId: "55",
              quantity: "2",
              disposition: "DAMAGE",
            },
          ],
        }),
      });
      return { status: response.status, body: await response.json() };
    }
  );
  assert.equal(result.status, 201);
  assert.equal(result.body.data.status, "PENDING");
  assert.equal(createArgs.data.items.create[0].refundAmount, "20.00");
});

test("rejects a pending return request", async () => {
  const tx = {
    salesReturn: {
      findUnique: async () => ({
        id: 71n,
        saleId: 41n,
        status: "PENDING",
        returnNumber: "RET-2026-TEST",
        reason: "Damaged packaging",
        requestedByUserId: 9n,
        processedByUserId: null,
        requestedAt: new Date("2026-12-30T10:00:00.000Z"),
        processedAt: null,
        sale: {
          saleNumber: "TXN-2026-TEST",
          totalAmount: "100.00",
          payments: [],
          salesReturns: [],
        },
        items: [],
        refunds: [],
      }),
      update: async (args) => ({
        id: 71n,
        returnNumber: "RET-2026-TEST",
        saleId: 41n,
        status: args.data.status,
        reason: "Damaged packaging",
        requestedByUserId: 9n,
        processedByUserId: 9n,
        requestedAt: new Date("2026-12-30T10:00:00.000Z"),
        processedAt: args.data.processedAt,
        sale: { saleNumber: "TXN-2026-TEST" },
        items: [],
        refunds: [],
      }),
    },
  };
  const prisma = { $transaction: async (callback) => callback(tx) };
  const result = await withApi(
    createSalesReturnRouter(prisma),
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/returns/71/process`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: "REJECTED" }),
      });
      return { status: response.status, body: await response.json() };
    }
  );
  assert.equal(result.status, 200);
  assert.equal(result.body.data.status, "REJECTED");
});

test("approves damage return, quarantines stock, records refund, and updates sale", async () => {
  let batchStockUpdate;
  let stockMovementCreate;
  let refundCreate;
  let saleUpdate;
  let findUniqueCalls = 0;
  const tx = {
    salesReturn: {
      findUnique: async () => {
        findUniqueCalls += 1;
        if (findUniqueCalls === 1) {
          return {
            id: 71n,
            saleId: 41n,
            status: "PENDING",
            returnNumber: "RET-2026-TEST",
            reason: "Damaged packaging",
            requestedByUserId: 9n,
            processedByUserId: null,
            requestedAt: new Date("2026-12-30T10:00:00.000Z"),
            processedAt: null,
            sale: {
              id: 41n,
              saleNumber: "TXN-2026-TEST",
              totalAmount: "100.00",
              payments: [{ amount: "100.00", status: "COMPLETED" }],
              salesReturns: [],
            },
            items: [
              {
                id: 81n,
                saleItemBatchAllocationId: 55n,
                quantity: "2.000",
                disposition: "DAMAGE",
                refundAmount: "20.00",
                saleItemBatchAllocation: {
                  batchId: 21n,
                  batch: {
                    batchStock: {
                      quantitySaleable: "10.000",
                      quantityQuarantined: "0.000",
                      version: 1,
                    },
                  },
                },
              },
            ],
            refunds: [],
          };
        }
        return {
          id: 71n,
          returnNumber: "RET-2026-TEST",
          saleId: 41n,
          status: "COMPLETED",
          reason: "Damaged packaging",
          requestedByUserId: 9n,
          processedByUserId: 9n,
          requestedAt: new Date("2026-12-30T10:00:00.000Z"),
          processedAt: new Date("2026-12-30T11:00:00.000Z"),
          sale: { saleNumber: "TXN-2026-TEST" },
          items: [],
          refunds: [],
        };
      },
      update: async () => ({
        id: 71n,
        status: "COMPLETED",
      }),
    },
    batchStock: {
      update: async (args) => {
        batchStockUpdate = args;
        return {};
      },
    },
    salesReturnItem: {
      update: async () => ({ id: 81n }),
    },
    stockMovement: {
      create: async (args) => {
        stockMovementCreate = args;
        return { id: 91n };
      },
    },
    saleRefund: {
      create: async (args) => {
        refundCreate = args;
        return { id: 92n };
      },
    },
    sale: {
      update: async (args) => {
        saleUpdate = args;
        return {};
      },
    },
  };
  const prisma = { $transaction: async (callback) => callback(tx) };
  const result = await withApi(
    createSalesReturnRouter(prisma),
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/returns/71/process`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          status: "APPROVED",
          paymentMethod: "CASH",
          reference: "REFUND-001",
        }),
      });
      return { status: response.status, body: await response.json() };
    }
  );
  assert.equal(result.status, 200);
  assert.equal(result.body.data.status, "COMPLETED");
  assert.equal(batchStockUpdate.data.quantityQuarantined.increment, "2.000");
  assert.equal(stockMovementCreate.data.stockBucket, "QUARANTINED");
  assert.equal(stockMovementCreate.data.movementType, "SALES_RETURN");
  assert.equal(refundCreate.data.amount, "20.00");
  assert.equal(saleUpdate.data.status, "PARTIALLY_REFUNDED");
});