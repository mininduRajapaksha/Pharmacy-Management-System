import assert from "node:assert/strict";
import test from "node:test";

import { createBatchService } from "../../src/services/batchService.js";

const batchInput = {
  medicineId: "12",
  batchNumber: "BCH-2026-046",
  manufacturedOn: "2026-01-05",
  expiryDate: "2028-01-05",
  purchasePrice: "4.50",
  quantity: "2000",
};

const buildBatch = (overrides = {}) => ({
  id: 8n,
  medicineId: 12n,
  batchNumber: "BCH-2026-046",
  manufacturedOn: new Date("2026-01-05T00:00:00.000Z"),
  expiryDate: new Date("2028-01-05T00:00:00.000Z"),
  purchasePrice: { toString: () => "4.50" },
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
  medicine: {
    id: 12n,
    code: "MED-012",
    name: "Example medicine",
    baseUnit: "tablet",
  },
  status: "ACTIVE",
  batchStock: {
    quantitySaleable: { toString: () => "2000.000" },
    quantityQuarantined: { toString: () => "0.000" },
  },
  ...overrides,
});

test("create batch serializes Prisma scalar types and records the actor", async () => {
  let received;
  const service = createBatchService({
    findMedicineById: async () => ({ id: 12n }),
    createBatch: async (input) => {
      received = input;
      return buildBatch();
    },
  });

  const result = await service.createBatch(batchInput, 5n);

  assert.equal(received.medicineId, 12n);
  assert.equal(received.createdByUserId, 5n);
  assert.equal(received.stockBucket, "SALEABLE");
  assert.equal(result.id, "8");
  assert.equal(result.medicineId, "12");
  assert.equal(result.purchasePrice, "4.50");
  assert.equal(result.quantitySaleable, "2000.000");
  assert.equal(result.manufacturedOn, "2026-01-05");
});

test("expired batches start with quarantined rather than saleable stock", async () => {
  let received;
  const service = createBatchService(
    {
      findMedicineById: async () => ({ id: 12n }),
      createBatch: async (input) => {
        received = input;
        return buildBatch({ status: "EXPIRED" });
      },
    },
    () => new Date("2026-01-01T00:00:00.000Z")
  );

  await service.createBatch(
    { ...batchInput, expiryDate: "2025-12-31" },
    5n
  );

  assert.equal(received.status, "EXPIRED");
  assert.equal(received.stockBucket, "QUARANTINED");
});

test("get batch returns a 404 service error when the repository finds no batch", async () => {
  const service = createBatchService({
    findBatchById: async () => null,
  });

  await assert.rejects(service.getBatch("99"), {
    statusCode: 404,
    message: "Batch not found",
  });
});

test("update batch serializes values and passes the actor to the repository", async () => {
  let received;
  const service = createBatchService(
    {
      findBatchById: async () => buildBatch(),
      updateBatch: async (...args) => {
        received = args;
        return buildBatch({
          batchNumber: "BCH-2026-047",
          status: "QUARANTINED",
        });
      },
    },
    () => new Date("2026-01-01T00:00:00.000Z")
  );

  const result = await service.updateBatch("8", {
    batchNumber: "BCH-2026-047",
  }, 7n);

  assert.equal(received[0], 8n);
  assert.equal(received[1].batchNumber, "BCH-2026-047");
  assert.equal(received[1].actorUserId, 7n);
  assert.equal(received[1].today, "2026-01-01");
  assert.equal(result.batchNumber, "BCH-2026-047");
  assert.equal(result.status, "QUARANTINED");
});

test("list batch serializes records and preserves pagination metadata", async () => {
  const service = createBatchService({
    listBatches: async () => ({
      items: [buildBatch()],
      total: 11,
    }),
  });

  const result = await service.listBatches({ page: 2, limit: 10 });

  assert.equal(result.items[0].id, "8");
  assert.deepEqual(result.pagination, {
    page: 2,
    limit: 10,
    total: 11,
    totalPages: 2,
  });
});
