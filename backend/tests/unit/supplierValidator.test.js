import assert from "node:assert/strict";
import test from "node:test";

import {
  createSupplierSchema,
  supplierHistoryQuerySchema,
  supplierIdSchema,
  supplierListQuerySchema,
  supplierStatusSchema,
  updateSupplierSchema,
} from "../../src/validators/supplierValidator.js";

test("create supplier trims required and optional text", () => {
  const result = createSupplierSchema.parse({
    supplierCode: " SUP-001 ",
    name: " State Pharmaceuticals ",
    email: " orders@example.lk ",
    phone: " +94112223333 ",
  });
  assert.equal(result.supplierCode, "SUP-001");
  assert.equal(result.name, "State Pharmaceuticals");
  assert.equal(result.email, "orders@example.lk");
  assert.equal(result.phone, "+94112223333");
});

test("create supplier accepts omitted nullable fields and rejects invalid input", () => {
  assert.equal(
    createSupplierSchema.safeParse({ supplierCode: "SUP-1", name: "Vendor" }).success,
    true
  );
  assert.equal(
    createSupplierSchema.safeParse({
      supplierCode: "SUP-1",
      name: "Vendor",
      email: "not-an-email",
    }).success,
    false
  );
  assert.equal(
    createSupplierSchema.safeParse({
      supplierCode: "SUP-1",
      name: "Vendor",
      unexpected: true,
    }).success,
    false
  );
});

test("supplier update requires a field and rejects unknown fields", () => {
  assert.equal(updateSupplierSchema.safeParse({}).success, false);
  assert.deepEqual(updateSupplierSchema.parse({ name: " Updated Vendor " }), {
    name: "Updated Vendor",
  });
  assert.equal(updateSupplierSchema.safeParse({ name: "Vendor", extra: 1 }).success, false);
});

test("supplier status and ID validators enforce supported values", () => {
  assert.deepEqual(supplierStatusSchema.parse({ status: "INACTIVE" }), {
    status: "INACTIVE",
  });
  assert.equal(supplierStatusSchema.safeParse({ status: "PAUSED" }).success, false);
  assert.equal(supplierIdSchema.safeParse("12").success, true);
  assert.equal(supplierIdSchema.safeParse("0").success, false);
  assert.equal(supplierIdSchema.safeParse("2x").success, false);
});

test("supplier list query applies defaults and caps page size", () => {
  assert.deepEqual(supplierListQuerySchema.parse({}), {
    page: 1,
    limit: 20,
  });
  assert.deepEqual(
    supplierListQuerySchema.parse({ search: "  Lanka ", status: "ACTIVE", page: "2", limit: "100" }),
    { search: "Lanka", status: "ACTIVE", page: 2, limit: 100 }
  );
  assert.equal(supplierListQuerySchema.safeParse({ limit: "101" }).success, false);
  assert.equal(supplierListQuerySchema.safeParse({ page: "0" }).success, false);
});

test("supplier history query applies pagination defaults and validates limits", () => {
  assert.deepEqual(supplierHistoryQuerySchema.parse({}), { page: 1, limit: 20 });
  assert.deepEqual(supplierHistoryQuerySchema.parse({ page: "3", limit: "50" }), {
    page: 3,
    limit: 50,
  });
  assert.equal(supplierHistoryQuerySchema.safeParse({ limit: "0" }).success, false);
});
