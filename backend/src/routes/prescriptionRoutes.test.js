import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { test } from "node:test";

import { createPrescriptionRouter } from "./prescriptionRoutes.js";

const ACTOR_ID = 9n;

function makeCustomer(overrides = {}) {
  return {
    id: 7n,
    customerNumber: "CUS-0007",
    name: "Nimal Perera",
    phone: "0771234567",
    email: "nimal@example.com",
    address: null,
    notes: null,
    status: "ACTIVE",
    createdAt: new Date("2026-12-01T10:00:00.000Z"),
    updatedAt: new Date("2026-12-01T10:00:00.000Z"),
    ...overrides,
  };
}

function makeMedicine(overrides = {}) {
  return {
    id: 21n,
    code: "AMX-500",
    name: "Amoxicillin 500mg Capsule",
    sellingPrice: "35.00",
    prescriptionRequired: true,
    isActive: true,
    ...overrides,
  };
}

function makePrescription(overrides = {}) {
  return {
    id: 31n,
    customerId: 7n,
    referenceNumber: "RX-2026-0001",
    prescribedOn: new Date("2026-12-10T00:00:00.000Z"),
    expiresOn: null,
    prescriberName: "Dr. Rohan Wijeratne",
    prescriberRegistration: null,
    status: "PENDING",
    createdByUserId: ACTOR_ID,
    reviewedByUserId: null,
    reviewedAt: null,
    verificationNotes: null,
    createdAt: new Date("2026-12-10T08:00:00.000Z"),
    updatedAt: new Date("2026-12-10T08:00:00.000Z"),
    customer: makeCustomer(),
    items: [
      {
        id: 41n,
        lineNumber: 1,
        medicineId: 21n,
        prescribedQuantity: "14.000",
        dosageInstructions: "Take twice daily",
        durationDays: 7,
        notes: null,
        medicine: makeMedicine(),
      },
    ],
    documents: [],
    ...overrides,
  };
}

async function withApi(router, callback, actor = { id: ACTOR_ID.toString(), role: "pharmacist" }) {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.user = actor;
    next();
  });
  app.use("/api/v1/prescriptions", router);
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Internal server error",
    });
  });

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  try {
    return await callback(`http://127.0.0.1:${address.port}/api/v1/prescriptions`);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve()))
    );
  }
}

async function parseResponse(response) {
  return { status: response.status, body: await response.json() };
}

test("creates a prescription with validated customer and nested medicine items", async () => {
  let createArgs;
  const tx = {
    customer: { findUnique: async () => makeCustomer() },
    medicine: { findMany: async () => [makeMedicine()] },
    prescription: {
      create: async (args) => {
        createArgs = args;
        return makePrescription({
          id: 31n,
          customerId: args.data.customerId,
          referenceNumber: args.data.referenceNumber,
          prescribedOn: args.data.prescribedOn,
          expiresOn: args.data.expiresOn,
          prescriberName: args.data.prescriberName,
          prescriberRegistration: args.data.prescriberRegistration,
          status: args.data.status,
          createdByUserId: args.data.createdByUserId,
          items: [
            {
              id: 41n,
              lineNumber: 1,
              medicineId: 21n,
              prescribedQuantity: "14.000",
              dosageInstructions: "Take twice daily",
              durationDays: 7,
              notes: null,
              medicine: makeMedicine(),
            },
          ],
        });
      },
    },
  };
  const prisma = {
    $transaction: async (callback) => callback(tx),
  };
  const result = await withApi(
    createPrescriptionRouter(prisma, { documentStorage: {} }),
    async (baseUrl) =>
      parseResponse(
        await fetch(baseUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            customerId: "7",
            referenceNumber: " rx-2026-0001 ",
            prescribedOn: "2026-12-10",
            prescriberName: "Dr. Rohan Wijeratne",
            items: [
              {
                medicineId: "21",
                prescribedQuantity: "14",
                dosageInstructions: "Take twice daily",
                durationDays: 7,
              },
            ],
          }),
        })
      )
  );

  assert.equal(result.status, 201, JSON.stringify(result.body));
  assert.equal(createArgs.data.customerId, 7n);
  assert.equal(createArgs.data.referenceNumber, "RX-2026-0001");
  assert.equal(createArgs.data.status, "PENDING");
  assert.equal(createArgs.data.createdByUserId, ACTOR_ID);
  assert.equal(createArgs.data.items.create[0].prescribedQuantity, "14.000");
  assert.equal(result.body.data.id, "31");
  assert.equal(result.body.data.items[0].medicine.code, "AMX-500");
});

test("searches prescriptions by reference or customer and supports pagination", async () => {
  let findManyArgs;
  let countArgs;
  const prisma = {
    prescription: {
      findMany: async (args) => {
        findManyArgs = args;
        return [makePrescription()];
      },
      count: async (args) => {
        countArgs = args;
        return 1;
      },
    },
  };
  const result = await withApi(
    createPrescriptionRouter(prisma, { documentStorage: {} }),
    async (baseUrl) =>
      parseResponse(
        await fetch(`${baseUrl}?search=Nimal&page=2&limit=5`)
      )
  );

  assert.equal(result.status, 200);
  assert.deepEqual(findManyArgs.where.OR[0], {
    referenceNumber: { contains: "Nimal" },
  });
  assert.deepEqual(findManyArgs.where.OR[1], {
    customer: { is: { name: { contains: "Nimal" } } },
  });
  assert.equal(findManyArgs.skip, 5);
  assert.equal(findManyArgs.take, 5);
  assert.deepEqual(countArgs.where, findManyArgs.where);
  assert.equal(result.body.data.prescriptions[0].id, "31");
});

test("records the authenticated responsible pharmacist when reviewing", async () => {
  let updateArgs;
  const prisma = {
    $transaction: async (callback) =>
      callback({
        prescription: {
          updateMany: async (args) => {
            updateArgs = args;
            return { count: 1 };
          },
          findUnique: async () =>
            makePrescription({
              ...updateArgs.data,
              status: updateArgs.data.status,
            }),
        },
      }),
  };
  const result = await withApi(
    createPrescriptionRouter(prisma, { documentStorage: {} }),
    async (baseUrl) =>
      parseResponse(
        await fetch(`${baseUrl}/31/review`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            status: "VERIFIED",
            verificationNotes: "Prescription details confirmed.",
          }),
        })
      )
  );

  assert.equal(result.status, 200);
  assert.equal(updateArgs.data.reviewedByUserId, ACTOR_ID);
  assert.equal(updateArgs.data.status, "VERIFIED");
  assert.equal(updateArgs.data.verificationNotes, "Prescription details confirmed.");
  assert.ok(updateArgs.data.reviewedAt instanceof Date);
});

test("updates a pending prescription and atomically replaces its medicine items", async () => {
  let updateArgs;
  const tx = {
    prescription: {
      findUnique: async () => ({
        id: 31n,
        customerId: 7n,
        status: "PENDING",
        prescribedOn: new Date("2026-12-10T00:00:00.000Z"),
      }),
      update: async (args) => {
        updateArgs = args;
        return makePrescription({
          referenceNumber: args.data.referenceNumber,
          ...args.data,
          items: [
            {
              id: 42n,
              lineNumber: 1,
              medicineId: 21n,
              prescribedQuantity: "5.000",
              dosageInstructions: "Take once daily",
              durationDays: 5,
              notes: null,
              medicine: makeMedicine(),
            },
          ],
        });
      },
    },
    customer: { findUnique: async () => makeCustomer() },
    medicine: { findMany: async () => [makeMedicine()] },
  };
  const prisma = { $transaction: async (callback) => callback(tx) };
  const result = await withApi(
    createPrescriptionRouter(prisma, { documentStorage: {} }),
    async (baseUrl) =>
      parseResponse(
        await fetch(`${baseUrl}/31`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            referenceNumber: "rx-2026-updated",
            items: [
              {
                medicineId: "21",
                prescribedQuantity: "5",
                dosageInstructions: "Take once daily",
                durationDays: 5,
              },
            ],
          }),
        })
      )
  );

  assert.equal(result.status, 200);
  assert.deepEqual(updateArgs.where, { id: 31n, status: "PENDING" });
  assert.equal(updateArgs.data.referenceNumber, "RX-2026-UPDATED");
  assert.deepEqual(updateArgs.data.items.deleteMany, {});
  assert.equal(updateArgs.data.items.create[0].prescribedQuantity, "5.000");
  assert.equal(result.body.data.items[0].dosageInstructions, "Take once daily");
});

test("uploads a supported prescription document and persists only its storage metadata", async () => {
  let documentArgs;
  let storedFile;
  const prisma = {
    prescription: { findUnique: async () => makePrescription() },
    prescriptionDocument: {
      create: async (args) => {
        documentArgs = args;
        return {
          id: 51n,
          ...args.data,
          uploadedAt: new Date("2026-12-10T09:00:00.000Z"),
        };
      },
    },
  };
  const documentStorage = {
    savePrescriptionDocument: async ({ buffer, originalFilename, contentType }) => {
      storedFile = { buffer, originalFilename, contentType };
      return `prescriptions/unique/${originalFilename}`;
    },
    removePrescriptionDocument: async () => {},
  };
  const result = await withApi(
    createPrescriptionRouter(prisma, { documentStorage }),
    async (baseUrl) => {
      const formData = new FormData();
      formData.append(
        "document",
        new Blob([Buffer.from("%PDF-1.7 prescription")], {
          type: "application/pdf",
        }),
        "doctor-prescription.pdf"
      );
      return parseResponse(
        await fetch(`${baseUrl}/31/documents`, {
          method: "POST",
          body: formData,
        })
      );
    }
  );

  assert.equal(result.status, 201);
  assert.equal(storedFile.originalFilename, "doctor-prescription.pdf");
  assert.equal(documentArgs.data.prescriptionId, 31n);
  assert.equal(documentArgs.data.uploadedByUserId, ACTOR_ID);
  assert.equal(documentArgs.data.storageKey, "prescriptions/unique/doctor-prescription.pdf");
  assert.equal(result.body.data.originalFilename, "doctor-prescription.pdf");
});

test("requires authentication and rejects document bytes that do not match the claimed type", async () => {
  let saveCount = 0;
  const prisma = {
    prescription: { findUnique: async () => makePrescription() },
    prescriptionDocument: { create: async () => assert.fail("Invalid files are not stored.") },
  };
  const documentStorage = {
    savePrescriptionDocument: async () => {
      saveCount += 1;
      return "prescriptions/not-used.pdf";
    },
    removePrescriptionDocument: async () => {},
  };
  const router = createPrescriptionRouter(prisma, { documentStorage });
  const unauthenticated = await withApi(
    router,
    async (baseUrl) => parseResponse(await fetch(baseUrl)),
    null
  );
  const invalidDocument = await withApi(router, async (baseUrl) => {
    const formData = new FormData();
    formData.append(
      "document",
      new Blob(["not a PDF"], { type: "application/pdf" }),
      "not-a-prescription.pdf"
    );
    return parseResponse(
      await fetch(`${baseUrl}/31/documents`, {
        method: "POST",
        body: formData,
      })
    );
  });

  assert.equal(unauthenticated.status, 401);
  assert.equal(invalidDocument.status, 400);
  assert.equal(saveCount, 0);
});
