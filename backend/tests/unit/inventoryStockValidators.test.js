import assert from "node:assert/strict";
import test from "node:test";

import {
  approachingExpiryQuerySchema,
  expiryRecordsQuerySchema,
  removeExpiredBatchSchema,
} from "../../src/validators/expiryValidator.js";
import {
  inventoryBatchQuerySchema,
  inventoryQuerySchema,
} from "../../src/validators/inventoryValidator.js";
import {
  createStockAdjustmentSchema,
  stockMovementsQuerySchema,
} from "../../src/validators/stockValidator.js";

test("expiry query defaults pagination while allowing a bounded threshold", () => {
  const defaults = approachingExpiryQuerySchema.safeParse({});
  assert.equal(defaults.success, true);
  if (defaults.success) {
    assert.equal(defaults.data.page, 1);
    assert.equal(defaults.data.limit, 20);
    assert.equal(defaults.data.days, undefined);
  }

  assert.equal(
    approachingExpiryQuerySchema.safeParse({ days: "3651" }).success,
    false
  );
  assert.equal(expiryRecordsQuerySchema.safeParse({ page: "0" }).success, false);
  assert.equal(
    removeExpiredBatchSchema.safeParse({ reason: "ok" }).success,
    false
  );
});

test("inventory filters accept supported availability values only", () => {
  assert.equal(
    inventoryQuerySchema.safeParse({
      search: "pain relief",
      availability: "low_stock",
      page: "2",
    }).success,
    true
  );
  assert.equal(
    inventoryBatchQuerySchema.safeParse({
      availability: "low_stock",
    }).success,
    false
  );
});

test("stock adjustment validation requires unique batch-bucket lines and a reason", () => {
  const duplicate = createStockAdjustmentSchema.safeParse({
    reason: "Stock count",
    items: [
      { batchId: "12", stockBucket: "SALEABLE", countedQuantity: "5.000" },
      { batchId: "12", stockBucket: "SALEABLE", countedQuantity: "4.000" },
    ],
  });
  assert.equal(duplicate.success, false);

  const valid = createStockAdjustmentSchema.safeParse({
    reason: "Stock count",
    items: [
      { batchId: "12", stockBucket: "SALEABLE", countedQuantity: "0" },
      { batchId: "12", stockBucket: "QUARANTINED", countedQuantity: "1.250" },
    ],
  });
  assert.equal(valid.success, true);
  assert.equal(stockMovementsQuerySchema.safeParse({ limit: "101" }).success, false);
});
