import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { test } from "node:test";

import { createSaleFulfillmentRouter } from "./saleFulfillmentRoutes.js";

const ACTOR_ID = 9n;

function makeStockService() {
  return {
    deductSaleStock: async () => ({
      record: { id: 41n, status: "DRAFT" },
      allocations: [],
      replayed: false,
    }),
    serializeAllocation: (allocation) => allocation,
  };
}

async function withApi(router, callback) {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.user = { id: ACTOR_ID.toString() };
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

async function parseResponse(response) {
  return { status: response.status, body: await response.json() };
}

function makeSale(overrides = {}) {
  return {
    id: 41n,
    saleNumber: "TXN-2026-TEST",
    invoiceNumber: "INV-2026-TEST",
    customerId: 7n,
    customerNameSnapshot: "Nimal Perera",
    cashierUserId: ACTOR_ID,
    status: "DRAFT",
    soldAt: new Date("2026-12-30T09:00:00.000Z"),
    currency: "LKR",
    subtotal: "100.00",
    discountAmount: "0.00",
    taxAmount: "0.00",
    totalAmount: "100.00",
    items: [],
    payments: [],
    ...overrides,
  };
}

test("stock-deduction endpoint returns allocation result", async () => {
  const prisma = {};
  const result = await withApi(
    createSaleFulfillmentRouter(prisma, { stockService: makeStockService() }),
    async (baseUrl) =>
      parseResponse(
        await fetch(`${baseUrl}/41/stock-deduction`, { method: "POST" })
      )
  );
  assert.equal(result.status, 201);
  assert.equal(result.body.data.saleId, "41");
  assert.equal(result.body.data.allocations.length, 0);
});

test("full payment completes sale and calculates change", async () => {
  let saleUpdate;
  const tx = {
    sale: {
      findUnique: async () => makeSale(),
      update: async (args) => {
        saleUpdate = args;
        return makeSale({ status: "COMPLETED" });
      },
    },
    salePayment: {
      create: async (args) => ({
        id: 80n,
        saleId: args.data.saleId,
        paymentMethod: args.data.paymentMethod,
        amount: args.data.amount,
        status: args.data.status,
        reference: args.data.reference,
        receivedAt: args.data.receivedAt,
        recordedByUserId: args.data.recordedByUserId,
      }),
    },
  };
  const prisma = { $transaction: async (callback) => callback(tx) };
  const result = await withApi(
    createSaleFulfillmentRouter(prisma, { stockService: makeStockService() }),
    async (baseUrl) =>
      parseResponse(
        await fetch(`${baseUrl}/41/payments`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            paymentMethod: "CASH",
            amount: "120.00",
            reference: "CASH-001",
          }),
        })
      )
  );
  assert.equal(result.status, 201);
  assert.equal(result.body.data.saleStatus, "COMPLETED");
  assert.equal(result.body.data.balanceDue, "0.00");
  assert.equal(result.body.data.changeDue, "20.00");
  assert.equal(saleUpdate.data.status, "COMPLETED");
});

test("partial payment leaves sale draft and reports balance", async () => {
  let saleUpdated = false;
  const tx = {
    sale: {
      findUnique: async () => makeSale(),
      update: async () => {
        saleUpdated = true;
      },
    },
    salePayment: {
      create: async (args) => ({
        id: 81n,
        saleId: args.data.saleId,
        paymentMethod: args.data.paymentMethod,
        amount: args.data.amount,
        status: args.data.status,
        reference: args.data.reference,
        receivedAt: args.data.receivedAt,
        recordedByUserId: args.data.recordedByUserId,
      }),
    },
  };
  const prisma = { $transaction: async (callback) => callback(tx) };
  const result = await withApi(
    createSaleFulfillmentRouter(prisma, { stockService: makeStockService() }),
    async (baseUrl) =>
      parseResponse(
        await fetch(`${baseUrl}/41/payments`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            paymentMethod: "CARD",
            amount: "40.00",
            reference: "CARD-001",
          }),
        })
      )
  );
  assert.equal(result.status, 201);
  assert.equal(result.body.data.saleStatus, "DRAFT");
  assert.equal(result.body.data.balanceDue, "60.00");
  assert.equal(saleUpdated, false);
});
