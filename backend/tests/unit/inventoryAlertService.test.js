import assert from "node:assert/strict";
import test from "node:test";

import { createInventoryAlertService } from "../../src/services/inventoryAlertService.js";

test("alert scan uses UTC date and forwards the configured expiry threshold", async () => {
  let input;
  const service = createInventoryAlertService(
    {
      scan: async (value) => {
        input = value;
        return {
          expiryWithinDays: value.expiryWithinDays,
          throughDate: "2026-04-10",
          lowStockCount: 2,
          approachingExpiryCount: 3,
          resolvedCount: 1,
        };
      },
    },
    () => new Date("2026-04-01T23:30:00.000Z")
  );

  const result = await service.scan(9);

  assert.deepEqual(input, {
    expiryWithinDays: 9,
    today: "2026-04-01",
  });
  assert.equal(result.approachingExpiryCount, 3);
});
