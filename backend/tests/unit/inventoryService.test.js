import assert from "node:assert/strict";
import test from "node:test";

import { createInventoryService } from "../../src/services/inventoryService.js";

const fixedClock = () => new Date("2026-12-26T00:00:00.000Z");

test("medicine inventory preserves decimal precision and flags reorder-level stock", async () => {
  let received;
  const service = createInventoryService(
    {
      listMedicines: async (input) => {
        received = input;
        return {
          items: [
            {
              id: "3",
              code: "MED-003",
              name: "Example",
              genericName: null,
              baseUnit: "tablet",
              reorderLevel: "5.000",
              quantityOnHand: "20000000000.001",
              quantityAvailable: "2.500",
              quantityQuarantined: "0.250",
            },
          ],
          total: 1,
        };
      },
    },
    fixedClock
  );

  const result = await service.listMedicines({
    search: "example",
    page: 1,
    limit: 20,
  });

  assert.equal(received.today, "2026-12-26");
  assert.equal(result.items[0].quantityOnHand, "20000000000.001");
  assert.equal(result.items[0].availability, "low_stock");
});

test("expired batch inventory exposes no saleable quantity", async () => {
  const service = createInventoryService(
    {
      findBatchById: async () => ({
        id: 12n,
        medicineId: 3n,
        batchNumber: "EXP-001",
        manufacturedOn: new Date("2025-01-01T00:00:00.000Z"),
        expiryDate: new Date("2026-12-25T00:00:00.000Z"),
        purchasePrice: "2.50",
        status: "ACTIVE",
        updatedAt: new Date("2026-12-25T00:00:00.000Z"),
        medicine: {
          id: 3n,
          code: "MED-003",
          name: "Example",
          baseUnit: "tablet",
          reorderLevel: "10.000",
        },
        batchStock: {
          quantitySaleable: "2.000",
          quantityQuarantined: "0",
        },
      }),
    },
    fixedClock
  );

  const result = await service.getBatchInventory("12");

  assert.equal(result.quantityOnHand, "2");
  assert.equal(result.quantityAvailable, "0");
  assert.equal(result.availability, "out_of_stock");
  assert.equal(result.status, "EXPIRED");
  assert.equal(result.storedStatus, "ACTIVE");
});

test("missing medicine inventory returns a 404", async () => {
  const service = createInventoryService({
    listMedicines: async () => ({ items: [], total: 0 }),
  });

  await assert.rejects(service.getMedicineInventory("50"), {
    statusCode: 404,
  });
});
