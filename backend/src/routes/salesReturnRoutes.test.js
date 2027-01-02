import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { test } from "node:test";

import { createSalesReturnRouter } from "./salesReturnRoutes.js";

async function withApi(router, callback) {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.user = { id: "9" };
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

test("creates a pending return request with calculated refund amount", async () => {
  const tx = {
    sale: {
      findFirst: async () => ({
        id: 41n,
        status: "COMPLETED",
        items: [
          {
            id: 81n,
            quantity: "2.000",
            lineTotal: "100.00",
            batchAllocations: [
              {
                id: 91n,
                quantity: "2.000",
                salesReturnItems: [],
              },
            ],
          },
        ],
      }),
    },
    salesReturn: {
      create: async (args) => ({
        id: 101n,
        returnNumber: args.data.returnNumber,
        saleId: args.data.saleId,
        status: args.data.status,
        reason: args.data.reason,
        requestedByUserId: args.data.requestedByUserId,
        processedByUserId: null,
        requestedAt: new Date("2027-01-02T10:00:00.000Z"),
        processedAt: null,
        sale: { saleNumber: "TXN-2027-001" },
        items: args.data.items.create.map((item, index) => ({
          id: BigInt(index + 1),
          saleItemBatchAllocationId: item.saleItemBatchAllocationId,
          quantity: item.quantity,
          disposition: item.disposition,
          refundAmount: item.refundAmount,
          saleItemBatchAllocation: {
            batchId: 201n,
            batch: { batchNumber: "BATCH-001" },
            saleItem: {
              medicineId: 21n,
              medicineCodeSnapshot: "PCM-500",
              medicineNameSnapshot: "Paracetamol",
            },
          },
        })),
        refunds: [],
      }),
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
          reason: "Customer changed their mind",
          items: [
            {
              allocationId: "91",
              quantity: "1",
              disposition: "RESTOCK",
            },
          ],
        }),
      });
      return { status: response.status, body: await response.json() };
    }
  );
  assert.equal(result.status, 201);
  assert.equal(result.body.data.status, "PENDING");
  assert.equal(result.body.data.items[0].refundAmount, "50.00");
});

test("rejects a pending return request", async () => {
  const tx = {
    salesReturn: {
      findUnique: async () => ({
        id: 101n,
        returnNumber: "RET-2027-001",
        saleId: 41n,
        status: "PENDING",
        reason: "Damaged",
        requestedByUserId: 9n,
        processedByUserId: null,
        requestedAt: new Date("2027-01-02T10:00:00.000Z"),
        processedAt: null,
        sale: {},
        items: [],
        refunds: [],
      }),
      update: async (args) => ({
        id: 101n,
        returnNumber: "RET-2027-001",
        saleId: 41n,
        status: args.data.status,
        reason: "Damaged",
        requestedByUserId: 9n,
        processedByUserId: args.data.processedByUserId,
        requestedAt: new Date("2027-01-02T10:00:00.000Z"),
        processedAt: args.data.processedAt,
        sale: { saleNumber: "TXN-2027-001" },
        items: [],
        refunds: [],
      }),
    },
  };
  const prisma = { $transaction: async (callback) => callback(tx) };
  const result = await withApi(
    createSalesReturnRouter(prisma),
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/returns/101/process`, {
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
