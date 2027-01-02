import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { test } from "node:test";

import { createSalesHistoryRouter } from "./salesHistoryRoutes.js";

async function withApi(router, callback) {
  const app = express();
  app.use("/api/v1/sales", router);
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

test("lists completed sales with pagination and filters", async () => {
  let findArgs;
  const prisma = {
    sale: {
      findMany: async (args) => {
        findArgs = args;
        return [
          {
            id: 41n,
            saleNumber: "TXN-2027-001",
            invoiceNumber: "INV-2027-001",
            customerId: 7n,
            customerNameSnapshot: "Nimal Perera",
            cashierUserId: 9n,
            status: "COMPLETED",
            soldAt: new Date("2027-01-02T10:00:00.000Z"),
            currency: "LKR",
            subtotal: "100.00",
            discountAmount: "0.00",
            taxAmount: "0.00",
            totalAmount: "100.00",
            items: [],
            payments: [],
          },
        ];
      },
      count: async () => 1,
    },
  };
  const result = await withApi(
    createSalesHistoryRouter(prisma),
    async (baseUrl) => {
      const response = await fetch(
        `${baseUrl}/history?search=Nimal&status=COMPLETED&fromDate=2027-01-01&toDate=2027-01-02&page=1&limit=20`
      );
      return { status: response.status, body: await response.json() };
    }
  );
  assert.equal(result.status, 200);
  assert.equal(result.body.data.sales.length, 1);
  assert.equal(result.body.data.pagination.total, 1);
  assert.equal(findArgs.where.status, "COMPLETED");
  assert.equal(findArgs.where.OR[2].customerNameSnapshot.contains, "Nimal");
});
