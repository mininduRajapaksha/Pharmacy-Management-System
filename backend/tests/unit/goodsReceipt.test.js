import assert from "node:assert/strict";
import test from "node:test";

import {
  validateReceiptQuantities,
} from "../../src/repositories/goodsReceiptRepository.js";
import { createGoodsReceiptSchema } from "../../src/validators/receivingValidator.js";

const orderItem = { id: 10n, orderedQuantity: "10.000" };

test("goods receipt quantity validation allows exact remaining fractional stock", () => {
  assert.doesNotThrow(() =>
    validateReceiptQuantities(
      [orderItem],
      [
        {
          purchaseOrderItemId: 10n,
          _sum: { receivedQuantity: "8.125" },
        },
      ],
      [{ purchaseOrderItemId: 10n, receivedQuantity: "1.875" }]
    )
  );
});

test("goods receipt quantity validation rejects even a 0.001 over-receipt", () => {
  assert.throws(
    () =>
      validateReceiptQuantities(
        [orderItem],
        [
          {
            purchaseOrderItemId: 10n,
            _sum: { receivedQuantity: "8.125" },
          },
        ],
        [{ purchaseOrderItemId: 10n, receivedQuantity: "1.876" }]
      ),
    { statusCode: 409, message: "Received quantity cannot exceed the purchase-order quantity" }
  );
});

test("receipt input rejects invalid calendar dates and repeated batch lines", () => {
  const base = {
    purchaseOrderId: "4",
    items: [
      {
        purchaseOrderItemId: "10",
        batchNumber: "B-1",
        manufacturedOn: "2026-02-30",
        expiryDate: "2027-01-01",
        receivedQuantity: "1",
      },
    ],
  };
  assert.equal(createGoodsReceiptSchema.safeParse(base).success, false);

  const validItem = {
    ...base.items[0],
    manufacturedOn: "2026-01-01",
  };
  assert.equal(
    createGoodsReceiptSchema.safeParse({
      ...base,
      items: [validItem, { ...validItem }],
    }).success,
    false
  );
});

test("receipt input records damaged quantities without accepting more than received", () => {
  const item = {
    purchaseOrderItemId: "10",
    batchNumber: "B-2",
    manufacturedOn: "2026-01-01",
    expiryDate: "2027-01-01",
    receivedQuantity: "10",
    damagedQuantity: "2.5",
  };

  const valid = createGoodsReceiptSchema.safeParse({
    purchaseOrderId: "4",
    items: [item],
  });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.items[0].damagedQuantity, "2.5");
  }

  assert.equal(
    createGoodsReceiptSchema.safeParse({
      purchaseOrderId: "4",
      items: [{ ...item, damagedQuantity: "10.001" }],
    }).success,
    false
  );
});
