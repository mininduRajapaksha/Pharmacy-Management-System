import assert from "node:assert/strict";
import test from "node:test";

import { createExpiryService } from "../../src/services/expiryService.js";

const buildBatch = (overrides = {}) => ({
  id: 12n,
  medicineId: 3n,
  batchNumber: "EXP-001",
  manufacturedOn: new Date("2025-01-01T00:00:00.000Z"),
  expiryDate: new Date("2026-12-25T00:00:00.000Z"),
  purchasePrice: "2.50",
  status: "ACTIVE",
  createdAt: new Date("2025-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-12-25T00:00:00.000Z"),
  medicine: {
    id: 3n,
    code: "MED-003",
    name: "Example",
    baseUnit: "tablet",
  },
  batchStock: {
    quantitySaleable: "2.125",
    quantityQuarantined: "0.500",
  },
  ...overrides,
});

test("approaching-expiry threshold produces an inclusive UTC end date", async () => {
  let received;
  const service = createExpiryService(
    {
      listApproaching: async (input) => {
        received = input;
        return { items: [], total: 0 };
      },
    },
    () => new Date("2026-12-26T19:00:00.000Z"),
    90
  );

  const result = await service.listApproaching({
    days: 5,
    page: 2,
    limit: 10,
  });

  assert.equal(received.today, "2026-12-26");
  assert.equal(received.throughDate, "2026-12-31");
  assert.equal(received.skip, 10);
  assert.equal(result.thresholdDays, 5);
});

test("expired list reports effective expiry even if stored status is stale", async () => {
  const service = createExpiryService(
    {
      listExpired: async () => ({
        items: [buildBatch()],
        total: 1,
      }),
    },
    () => new Date("2026-12-26T00:00:00.000Z")
  );

  const result = await service.listExpired({ page: 1, limit: 20 });

  assert.equal(result.items[0].storedStatus, "ACTIVE");
  assert.equal(result.items[0].status, "EXPIRED");
  assert.equal(result.items[0].quantityOnHand, "2.625");
});

test("expired batch removal passes actor, reason, and batch ID to repository", async () => {
  let received;
  const service = createExpiryService(
    {
      removeExpiredBatch: async (input) => {
        received = input;
        return buildBatch({
          status: "REMOVED",
          stockAdjustmentItems: [
            {
              stockAdjustment: {
                reason: "Expired batch removal: Disposed expired stock",
                createdAt: new Date("2026-12-26T00:00:00.000Z"),
              },
            },
          ],
        });
      },
    },
    () => new Date("2026-12-26T00:00:00.000Z")
  );

  const result = await service.removeExpiredBatch(
    "12",
    "Disposed expired stock",
    8n
  );

  assert.equal(received.id, 12n);
  assert.equal(received.actorUserId, 8n);
  assert.equal(received.today, "2026-12-26");
  assert.equal(result.status, "REMOVED");
  assert.equal(result.removalReason, "Disposed expired stock");
});
