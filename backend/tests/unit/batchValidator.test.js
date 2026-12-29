import assert from "node:assert/strict";
import test from "node:test";

import {
  batchIdSchema,
  createBatchSchema,
  listBatchesQuerySchema,
  updateBatchSchema,
} from "../../src/validators/batchValidator.js";

const validBatch = {
  medicineId: "12",
  batchNumber: "BCH-2026-046",
  manufacturedOn: "2026-01-05",
  expiryDate: "2028-01-05",
  purchasePrice: "4.50",
  quantity: "2000",
};

test("create batch validation accepts valid dates and decimal quantities", () => {
  const result = createBatchSchema.safeParse(validBatch);

  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.quantity, "2000");
    assert.equal(result.data.purchasePrice, "4.50");
  }
});

test("create batch validation rejects invalid dates and expiry before manufacturing", () => {
  assert.equal(
    createBatchSchema.safeParse({
      ...validBatch,
      manufacturedOn: "2026-02-30",
    }).success,
    false
  );
  assert.equal(
    createBatchSchema.safeParse({
      ...validBatch,
      expiryDate: "2025-12-31",
    }).success,
    false
  );
});

test("batch validation rejects over-precision and negative values", () => {
  assert.equal(
    createBatchSchema.safeParse({
      ...validBatch,
      purchasePrice: "1.999",
    }).success,
    false
  );
  assert.equal(
    createBatchSchema.safeParse({
      ...validBatch,
      quantity: "-1",
    }).success,
    false
  );
});

test("update validation requires at least one allowed field", () => {
  assert.equal(updateBatchSchema.safeParse({}).success, false);
  assert.equal(
    updateBatchSchema.safeParse({ medicineId: "13" }).success,
    false
  );
  assert.equal(
    updateBatchSchema.safeParse({ batchNumber: "BCH-2026-047" }).success,
    true
  );
});

test("list query validation supplies pagination defaults and caps page size", () => {
  const defaults = listBatchesQuerySchema.safeParse({});
  assert.equal(defaults.success, true);
  if (defaults.success) {
    assert.equal(defaults.data.page, 1);
    assert.equal(defaults.data.limit, 20);
  }

  assert.equal(
    listBatchesQuerySchema.safeParse({ limit: "101" }).success,
    false
  );
  assert.equal(batchIdSchema.safeParse("0").success, false);
});
