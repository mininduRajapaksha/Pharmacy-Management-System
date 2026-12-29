import assert from "node:assert/strict";
import test from "node:test";

import { shouldCreateLowStockAlert } from "../../src/repositories/inventoryAlertRepository.js";

test("low stock alert includes inventory at or below the reorder level", () => {
  assert.equal(shouldCreateLowStockAlert("9.999", "10"), true);
  assert.equal(shouldCreateLowStockAlert("10", "10.000"), true);
  assert.equal(shouldCreateLowStockAlert("10.001", "10"), false);
});

test("zero reorder level does not create a low stock alert", () => {
  assert.equal(shouldCreateLowStockAlert("0", "0"), false);
  assert.equal(shouldCreateLowStockAlert("0", "0.000"), false);
});
