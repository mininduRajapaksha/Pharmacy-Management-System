import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { test } from "node:test";

import { createSalesHistoryRouter } from "./salesHistoryRoutes.js";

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

function makeSale(overrides = {}) {
  return {
    id: 41n,
    saleNumber: "TXN-2026-TEST",
    invoiceNumber: "INV-2026-TEST",
    customerId: 7n,
    customerNameSnapshot: "Nimal Perera",
    cashierUserId: 9n,
    status: "COMPLETED",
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

test("lists completed sales with filters and pagination", async () => {
  let findArgs;
  let countArgs;
  const prisma = {
    sale: {
      findMany: async (args) => {
        findArgs = args;
        return [makeSale()];
      },
      count: async (args) => {
        countArgs = args;
        return 1;
      },
    },
  };
  const result = await withApi(
    createSalesHistoryRouter(prisma),
    async (baseUrl) => {
      const response = await fetch(
        `${baseUrl}/history?search=TXN&status=COMPLETED&customerId=7&page=1&limit=10`
      );
      return { status: response.status, body: await response.json() };
    }
  );
  assert.equal(result.status, 200);
  assert.equal(result.body.data.sales[0].transactionNumber, "TXN-2026-TEST");
  assert.equal(result.body.data.pagination.total, 1);
  assert.deepEqual(findArgs.where.status, "COMPLETED");
  assert.equal(findArgs.where.customerId, 7n);
  assert.equal(countArgs.where.customerId, 7n);
});

test("returns a completed sale detail", async () => {
  const prisma = {
    sale: {
      findFirst: async (args) => {
        assert.equal(args.where.id, 41n);
        assert.deepEqual(args.where.status, {
          in: ["COMPLETED", "REFUNDED", "PARTIALLY_REFUNDED"],
        });
        return makeSale();
      },
    },
  };
  const result = await withApi(
    createSalesHistoryRouter(prisma),
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/history/41`);
      return { status: response.status, body: await response.json() };
    }
  );
  assert.equal(result.status, 200);
  assert.equal(result.body.data.id, "41");
});