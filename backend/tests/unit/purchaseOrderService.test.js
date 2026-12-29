import assert from "node:assert/strict";
import test from "node:test";

import { calculatePurchaseOrderTotals } from "../../src/services/purchaseOrderService.js";

test("purchase-order totals use exact quantity, currency, and tax rounding", () => {
  const totals = calculatePurchaseOrderTotals([
    {
      medicineId: "1",
      orderedQuantity: "1.005",
      unitCost: "2.00",
      taxRate: "7.5000",
    },
    {
      medicineId: "2",
      orderedQuantity: "0.333",
      unitCost: "1.01",
      taxRate: "0",
    },
  ]);

  assert.deepEqual(
    {
      subtotal: totals.subtotal,
      taxAmount: totals.taxAmount,
      totalAmount: totals.totalAmount,
      lineTotals: totals.items.map((item) => item.lineTotal),
    },
    {
      subtotal: "2.35",
      taxAmount: "0.15",
      totalAmount: "2.50",
      lineTotals: ["2.01", "0.34"],
    }
  );
});
