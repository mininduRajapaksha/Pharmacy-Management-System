import assert from "node:assert/strict";
import test from "node:test";

import { createSupplierService } from "../../src/services/supplierService.js";

const buildSupplier = (overrides = {}) => ({
  id: 12n,
  supplierCode: "SUP-012",
  name: "Example Supplier",
  status: "ACTIVE",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
  ...overrides,
});

test("supplier creation sets active status and serializes its database ID", async () => {
  let input;
  const service = createSupplierService({
    create: async (value) => {
      input = value;
      return buildSupplier();
    },
  });

  const result = await service.create({
    supplierCode: "SUP-012",
    name: "Example Supplier",
  });

  assert.equal(input.status, "ACTIVE");
  assert.equal(result.id, "12");
  assert.equal(result.status, "ACTIVE");
});

test("supplier duplicate-code conflicts are mapped to HTTP 409", async () => {
  const service = createSupplierService({
    create: async () => {
      throw { code: "P2002" };
    },
  });

  await assert.rejects(
    service.create({ supplierCode: "SUP-012", name: "Example Supplier" }),
    { statusCode: 409 }
  );
});