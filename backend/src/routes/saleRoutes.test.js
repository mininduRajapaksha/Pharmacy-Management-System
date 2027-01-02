import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { test } from "node:test";

import { createSaleRouter } from "./saleRoutes.js";

const CASHIER_ID = 9n;

function makeCustomer(overrides = {}) {
  return {
    id: 7n,
    name: "Nimal Perera",
    status: "ACTIVE",
    ...overrides,
  };
}

function makeMedicine(overrides = {}) {
  return {
    id: 21n,
    code: "PCM-500",
    name: "Paracetamol 500mg Tablet",
    sellingPrice: "10.00",
    isActive: true,
    prescriptionRequired: false,
    ...overrides,
  };
}

async function withApi(router, callback, actor = { id: CASHIER_ID.toString() }) {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.user = actor;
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

test("creates a draft sale using server prices and links customer and prescription items", async () => {
  let createArgs;
  const tx = {
    sale: {
      findUnique: async () => null,
      create: async (args) => {
        createArgs = args;
        return {
          id: 41n,
          saleNumber: args.data.saleNumber,
          invoiceNumber: args.data.invoiceNumber,
          customerId: args.data.customerId,
          customerNameSnapshot: args.data.customerNameSnapshot,
          cashierUserId: args.data.cashierUserId,
          status: args.data.status,
          soldAt: new Date("2026-12-22T08:00:00.000Z"),
          currency: args.data.currency,
          subtotal: args.data.subtotal,
          discountAmount: args.data.discountAmount,
          taxAmount: args.data.taxAmount,
          totalAmount: args.data.totalAmount,
          items: args.data.items.create.map((item, index) => ({
            id: BigInt(index + 1),
            ...item,
          })),
          payments: [],
        };
      },
    },
    customer: { findUnique: async () => makeCustomer() },
    prescription: {
      findFirst: async () => ({
        id: 31n,
        customerId: 7n,
        items: [
          {
            id: 51n,
            medicineId: 21n,
          },
        ],
      }),
    },
    medicine: {
      findMany: async () => [
        makeMedicine(),
        makeMedicine({
          id: 22n,
          code: "IBU-200",
          name: "Ibuprofen 200mg Tablet",
          sellingPrice: "5.50",
        }),
      ],
    },
  };
  const prisma = { $transaction: async (callback) => callback(tx) };
  const result = await withApi(
    createSaleRouter(prisma),
    async (baseUrl) =>
      parseResponse(
        await fetch(baseUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            customerId: "7",
            prescriptionId: "31",
            items: [
              { medicineId: "21", quantity: 2 },
              { medicineId: "22", quantity: 3 },
            ],
          }),
        })
      )
  );

  assert.equal(result.status, 201);
  assert.equal(createArgs.data.cashierUserId, CASHIER_ID);
  assert.equal(createArgs.data.customerId, 7n);
  assert.equal(createArgs.data.customerNameSnapshot, "Nimal Perera");
  assert.equal(createArgs.data.status, "DRAFT");
  assert.equal(createArgs.data.subtotal, "36.50");
  assert.equal(createArgs.data.discountAmount, "0.00");
  assert.equal(createArgs.data.totalAmount, "36.50");
  assert.equal(createArgs.data.items.create[0].prescriptionItemId, 51n);
  assert.equal(createArgs.data.items.create[1].prescriptionItemId, null);
  assert.match(
    createArgs.data.saleNumber,
    new RegExp(`^TXN-${new Date().getFullYear()}-`)
  );
  assert.notEqual(createArgs.data.saleNumber, createArgs.data.invoiceNumber);
  assert.equal(result.body.data.items.length, 2);
  assert.deepEqual(result.body.data.payments, []);
});

test("applies validated discount and exact decimal quantity calculations", async () => {
  let createArgs;
  const tx = {
    sale: {
      findUnique: async () => null,
      create: async (args) => {
        createArgs = args;
        return {
          id: 41n,
          ...args.data,
          soldAt: new Date("2026-12-22T08:00:00.000Z"),
          items: args.data.items.create.map((item, index) => ({
            id: BigInt(index + 1),
            ...item,
          })),
          payments: [],
        };
      },
    },
    customer: { findUnique: async () => null },
    medicine: { findMany: async () => [makeMedicine()] },
  };
  const result = await withApi(
    createSaleRouter({ $transaction: async (callback) => callback(tx) }),
    async (baseUrl) =>
      parseResponse(
        await fetch(baseUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            items: [{ medicineId: "21", quantity: "1.250" }],
            discountAmount: "1.25",
          }),
        })
      )
  );

  assert.equal(result.status, 201);
  assert.equal(createArgs.data.subtotal, "12.50");
  assert.equal(createArgs.data.discountAmount, "1.25");
  assert.equal(createArgs.data.totalAmount, "11.25");
  assert.equal(createArgs.data.items.create[0].quantity, "1.250");
  assert.equal(createArgs.data.items.create[0].discountAmount, "1.25");
  assert.equal(createArgs.data.items.create[0].lineTotal, "11.25");
});

test("returns the existing sale for a matching idempotency key without duplicate creation", async () => {
  let createCount = 0;
  const existing = {
    id: 41n,
    saleNumber: "TXN-2026-EXISTING",
    invoiceNumber: "INV-2026-EXISTING",
    customerId: 7n,
    cashierUserId: CASHIER_ID,
    status: "DRAFT",
    soldAt: new Date("2026-12-22T08:00:00.000Z"),
    currency: "LKR",
    subtotal: "10.00",
    discountAmount: "0.00",
    taxAmount: "0.00",
    totalAmount: "10.00",
    items: [
      {
        id: 1n,
        medicineId: 21n,
        prescriptionItemId: null,
        medicineCodeSnapshot: "PCM-500",
        medicineNameSnapshot: "Paracetamol 500mg Tablet",
        quantity: "1.000",
        unitPrice: "10.00",
        discountAmount: "0.00",
        taxAmount: "0.00",
        lineTotal: "10.00",
      },
    ],
    payments: [],
  };
  const tx = {
    sale: {
      findUnique: async () => existing,
      create: async () => {
        createCount += 1;
      },
    },
    customer: { findUnique: async () => makeCustomer() },
    medicine: { findMany: async () => [makeMedicine()] },
  };
  const result = await withApi(
    createSaleRouter({ $transaction: async (callback) => callback(tx) }),
    async (baseUrl) =>
      parseResponse(
        await fetch(baseUrl, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "idempotency-key": "checkout-123",
          },
          body: JSON.stringify({
            customerId: "7",
            items: [{ medicineId: "21", quantity: 1 }],
          }),
        })
      )
  );

  assert.equal(result.status, 200);
  assert.equal(result.body.data.transactionNumber, existing.saleNumber);
  assert.equal(createCount, 0);
});

test("rejects inactive customers", async () => {
  const tx = {
    sale: { findUnique: async () => null },
    customer: { findUnique: async () => makeCustomer({ status: "INACTIVE" }) },
    medicine: { findMany: async () => [makeMedicine()] },
  };
  const result = await withApi(
    createSaleRouter({ $transaction: async (callback) => callback(tx) }),
    async (baseUrl) =>
      parseResponse(
        await fetch(baseUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            customerId: "7",
            items: [{ medicineId: "21", quantity: 1 }],
          }),
        })
      )
  );

  assert.equal(result.status, 400);
  assert.match(result.body.message, /active customer/i);
});

test("rejects a prescription that is not owned by the sale customer", async () => {
  const tx = {
    sale: { findUnique: async () => null },
    customer: { findUnique: async () => makeCustomer() },
    prescription: { findFirst: async () => null },
  };
  const result = await withApi(
    createSaleRouter({ $transaction: async (callback) => callback(tx) }),
    async (baseUrl) =>
      parseResponse(
        await fetch(baseUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            customerId: "7",
            prescriptionId: "31",
            items: [{ medicineId: "21", quantity: 1 }],
          }),
        })
      )
  );

  assert.equal(result.status, 400);
  assert.match(result.body.message, /belong to the selected customer/i);
});

test("rejects a discount greater than the calculated subtotal", async () => {
  const tx = {
    sale: { findUnique: async () => null },
    medicine: { findMany: async () => [makeMedicine()] },
  };
  const result = await withApi(
    createSaleRouter({ $transaction: async (callback) => callback(tx) }),
    async (baseUrl) =>
      parseResponse(
        await fetch(baseUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            items: [{ medicineId: "21", quantity: 1 }],
            discountAmount: "10.01",
          }),
        })
      )
  );

  assert.equal(result.status, 400);
  assert.match(result.body.message, /discount cannot exceed/i);
});
