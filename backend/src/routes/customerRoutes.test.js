import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { test } from "node:test";

import { createCustomerRouter } from "./customerRoutes.js";

function makeCustomer(overrides = {}) {
  return {
    id: 7n,
    customerNumber: "CUS-TEST-0007",
    name: "Nimal Perera",
    phone: "0771234567",
    email: "nimal@example.com",
    address: "42 Galle Road",
    notes: null,
    status: "ACTIVE",
    createdAt: new Date("2026-12-01T10:00:00.000Z"),
    updatedAt: new Date("2026-12-01T10:00:00.000Z"),
    ...overrides,
  };
}

async function withCustomerApi(prisma, callback) {
  const app = express();
  app.use(express.json());
  app.use("/api/v1/customers", createCustomerRouter(prisma));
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
    return await callback(`http://127.0.0.1:${address.port}/api/v1/customers`);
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

test("registers a customer and maps contactNumber to the shared phone field", async () => {
  let createArgs;
  const prisma = {
    customer: {
      create: async (args) => {
        createArgs = args;
        return makeCustomer({ ...args.data, id: 7n });
      },
    },
  };

  const result = await withCustomerApi(prisma, async (baseUrl) =>
    parseResponse(
      await fetch(baseUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "  Nimal Perera ",
          contactNumber: "0771234567",
          email: "nimal@example.com",
          address: "42 Galle Road",
        }),
      })
    )
  );

  assert.equal(result.status, 201);
  assert.match(createArgs.data.customerNumber, /^CUS-[0-9A-F-]{36}$/);
  assert.equal(createArgs.data.name, "Nimal Perera");
  assert.equal(createArgs.data.phone, "0771234567");
  assert.equal(createArgs.data.status, "ACTIVE");
  assert.equal(result.body.data.id, "7");
  assert.equal(result.body.data.contactNumber, "0771234567");
});

test("searches customers by name or phone and applies status and pagination filters", async () => {
  let findManyArgs;
  let countArgs;
  const prisma = {
    customer: {
      findMany: async (args) => {
        findManyArgs = args;
        return [makeCustomer()];
      },
      count: async (args) => {
        countArgs = args;
        return 11;
      },
    },
  };

  const result = await withCustomerApi(prisma, async (baseUrl) =>
    parseResponse(
      await fetch(
        `${baseUrl}?search=Nimal&status=ACTIVE&page=2&limit=5`
      )
    )
  );

  assert.equal(result.status, 200);
  assert.deepEqual(findManyArgs.where.OR, [
    { name: { contains: "Nimal" } },
    { phone: { contains: "Nimal" } },
  ]);
  assert.equal(findManyArgs.where.status, "ACTIVE");
  assert.equal(findManyArgs.skip, 5);
  assert.equal(findManyArgs.take, 5);
  assert.deepEqual(countArgs.where, findManyArgs.where);
  assert.equal(result.body.data.pagination.totalPages, 3);
  assert.equal(result.body.data.customers[0].id, "7");
});

test("updates customer fields and supports soft deactivation", async () => {
  const updates = [];
  const prisma = {
    customer: {
      findUnique: async () => makeCustomer(),
      update: async (args) => {
        updates.push(args);
        return makeCustomer({ ...args.data });
      },
    },
  };

  const result = await withCustomerApi(prisma, async (baseUrl) => {
    const update = await parseResponse(
      await fetch(`${baseUrl}/7`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "", address: "  New address " }),
      })
    );
    const deactivate = await parseResponse(
      await fetch(`${baseUrl}/7/status`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: "INACTIVE" }),
      })
    );
    return { update, deactivate };
  });

  assert.equal(result.update.status, 200);
  assert.equal(updates[0].data.email, null);
  assert.equal(updates[0].data.address, "New address");
  assert.equal(result.deactivate.status, 200);
  assert.equal(result.deactivate.body.data.status, "INACTIVE");
});

test("returns paginated completed purchases with item and payment details", async () => {
  let saleFindArgs;
  let saleCountArgs;
  const purchase = {
    id: 42n,
    saleNumber: "TXN-2026-0042",
    invoiceNumber: "INV-2026-0042",
    soldAt: new Date("2026-12-18T09:30:00.000Z"),
    status: "COMPLETED",
    currency: "LKR",
    subtotal: "300.00",
    discountAmount: "0.00",
    taxAmount: "0.00",
    totalAmount: "300.00",
    items: [
      {
        id: 51n,
        medicineId: 12n,
        medicineCodeSnapshot: "PCM-500",
        medicineNameSnapshot: "Paracetamol 500mg Tablet",
        quantity: "30.000",
        unitPrice: "10.00",
        discountAmount: "0.00",
        taxAmount: "0.00",
        lineTotal: "300.00",
      },
    ],
    payments: [
      {
        id: 63n,
        paymentMethod: "CASH",
        amount: "300.00",
        status: "COMPLETED",
        reference: null,
        receivedAt: new Date("2026-12-18T09:30:00.000Z"),
      },
    ],
  };
  const prisma = {
    customer: { findUnique: async () => makeCustomer() },
    sale: {
      findMany: async (args) => {
        saleFindArgs = args;
        return [purchase];
      },
      count: async (args) => {
        saleCountArgs = args;
        return 1;
      },
    },
  };

  const result = await withCustomerApi(prisma, async (baseUrl) =>
    parseResponse(await fetch(`${baseUrl}/7/purchase-history?page=1&limit=10`))
  );

  assert.equal(result.status, 200);
  assert.deepEqual(saleFindArgs.where, { customerId: 7n, status: "COMPLETED" });
  assert.deepEqual(saleCountArgs.where, saleFindArgs.where);
  assert.equal(result.body.data.customer.id, "7");
  assert.equal(result.body.data.purchases[0].transactionNumber, "TXN-2026-0042");
  assert.equal(result.body.data.purchases[0].items[0].quantity, "30.000");
  assert.equal(result.body.data.purchases[0].payments[0].amount, "300.00");
});

test("rejects invalid customer input and reports missing customers", async () => {
  const prisma = {
    customer: {
      create: async () => {
        throw new Error("Invalid input should not reach persistence.");
      },
      findUnique: async () => null,
    },
  };

  const result = await withCustomerApi(prisma, async (baseUrl) => {
    const invalid = await parseResponse(
      await fetch(baseUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: " ", contactNumber: "bad" }),
      })
    );
    const missing = await parseResponse(await fetch(`${baseUrl}/7`));
    return { invalid, missing };
  });

  assert.equal(result.invalid.status, 400);
  assert.equal(result.invalid.body.success, false);
  assert.equal(result.missing.status, 404);
  assert.equal(result.missing.body.message, "Customer not found.");
});
