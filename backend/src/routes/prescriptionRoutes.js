import { randomUUID } from "node:crypto";
import { Router } from "express";
import multer from "multer";

import {
  createPrescriptionSchema,
  prescriptionListQuerySchema,
  reviewPrescriptionSchema,
  updatePrescriptionSchema,
} from "../validators/prescriptionValidators.js";
import {
  prescriptionDocumentStorage,
  validatePrescriptionDocument,
} from "../services/prescriptionDocumentStorage.js";

const MAX_UNSIGNED_BIGINT = 18446744073709551615n;
const ID_PATTERN = /^[1-9]\d{0,19}$/;
const DOCUMENT_MAX_SIZE = 10 * 1024 * 1024;
const parseDocumentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: DOCUMENT_MAX_SIZE, files: 1 },
}).single("document");

function parseId(value) {
  if (!ID_PATTERN.test(value)) return null;
  const id = BigInt(value);
  return id <= MAX_UNSIGNED_BIGINT ? id : null;
}

function getActorId(req) {
  if (!req.user?.id || !ID_PATTERN.test(String(req.user.id))) return null;
  const id = BigInt(req.user.id);
  return id <= MAX_UNSIGNED_BIGINT ? id : null;
}

function requireActor(req, res, next) {
  if (getActorId(req) === null) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required for prescription operations.",
    });
  }
  return next();
}

function sendValidationError(res, error) {
  return res.status(400).json({
    success: false,
    message: "Validation failed.",
    errors: error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  });
}

function sendNotFound(res, message) {
  return res.status(404).json({ success: false, message });
}

function sendConflict(res, message) {
  return res.status(409).json({ success: false, message });
}

function parseQuantity(value) {
  const [whole, fraction = ""] = String(value).split(".");
  return `${whole}.${fraction.padEnd(3, "0")}`;
}

function serializeDocument(document) {
  return {
    id: document.id.toString(),
    originalFilename: document.originalFilename,
    contentType: document.contentType,
    uploadedAt: document.uploadedAt.toISOString(),
  };
}

function serializePrescription(prescription) {
  return {
    id: prescription.id.toString(),
    referenceNumber: prescription.referenceNumber,
    customerId: prescription.customerId.toString(),
    customer: prescription.customer
      ? {
          id: prescription.customer.id.toString(),
          customerNumber: prescription.customer.customerNumber,
          name: prescription.customer.name,
          contactNumber: prescription.customer.phone,
        }
      : undefined,
    prescribedOn: prescription.prescribedOn.toISOString().slice(0, 10),
    expiresOn: prescription.expiresOn?.toISOString().slice(0, 10) ?? null,
    prescriberName: prescription.prescriberName,
    prescriberRegistration: prescription.prescriberRegistration,
    status: prescription.status,
    createdByUserId: prescription.createdByUserId.toString(),
    reviewedByUserId: prescription.reviewedByUserId?.toString() ?? null,
    reviewedAt: prescription.reviewedAt?.toISOString() ?? null,
    verificationNotes: prescription.verificationNotes,
    createdAt: prescription.createdAt.toISOString(),
    updatedAt: prescription.updatedAt.toISOString(),
    items: (prescription.items || []).map((item) => ({
      id: item.id.toString(),
      lineNumber: item.lineNumber,
      medicineId: item.medicineId.toString(),
      medicine: item.medicine
        ? {
            code: item.medicine.code,
            name: item.medicine.name,
            prescriptionRequired: item.medicine.prescriptionRequired,
          }
        : undefined,
      prescribedQuantity: item.prescribedQuantity.toString(),
      dosageInstructions: item.dosageInstructions,
      durationDays: item.durationDays,
      notes: item.notes,
    })),
    documents: (prescription.documents || []).map(serializeDocument),
  };
}

const prescriptionInclude = {
  customer: true,
  items: {
    include: { medicine: true },
    orderBy: { lineNumber: "asc" },
  },
  documents: { orderBy: { uploadedAt: "desc" } },
};

function mapPrescriptionDatabaseError(error, next) {
  if (error?.code === "P2002") {
    return next(
      Object.assign(
        new Error("A prescription with this reference number already exists."),
        { statusCode: 409 }
      )
    );
  }
  return next(error);
}

function mapPrescriptionItem(item, index) {
  return {
    lineNumber: index + 1,
    medicineId: BigInt(item.medicineId),
    prescribedQuantity: parseQuantity(item.prescribedQuantity),
    dosageInstructions: item.dosageInstructions,
    durationDays: item.durationDays ?? null,
    notes: item.notes || null,
  };
}

async function ensureCustomerAndMedicines(tx, customerId, items) {
  const customer = await tx.customer.findUnique({
    where: { id: BigInt(customerId) },
    select: { id: true, status: true },
  });
  if (!customer || customer.status !== "ACTIVE") {
    return { error: "Select an active customer before saving a prescription." };
  }

  const medicineIds = items.map((item) => BigInt(item.medicineId));
  const medicines = await tx.medicine.findMany({
    where: { id: { in: medicineIds }, isActive: true },
    select: { id: true },
  });
  if (medicines.length !== medicineIds.length) {
    return { error: "Every prescription item must reference an active medicine." };
  }
  return { customer, medicines };
}

function uploadErrorMiddleware(req, res, next) {
  return parseDocumentUpload(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const message =
        error.code === "LIMIT_FILE_SIZE"
          ? "Prescription documents must be 10 MB or smaller."
          : "Upload exactly one prescription document using the document field.";
      return res.status(400).json({ success: false, message });
    }
    return next(error);
  });
}

export function createPrescriptionRouter(
  prisma,
  { documentStorage = prescriptionDocumentStorage } = {}
) {
  const router = Router();
  router.use(requireActor);

  router.get("/", async (req, res, next) => {
    const parsedQuery = prescriptionListQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) return sendValidationError(res, parsedQuery.error);

    const { search, customerId, status, page, limit } = parsedQuery.data;
    const where = {
      ...(customerId ? { customerId: BigInt(customerId) } : {}),
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { referenceNumber: { contains: search } },
              { customer: { is: { name: { contains: search } } } },
              { customer: { is: { phone: { contains: search } } } },
            ],
          }
        : {}),
    };

    try {
      const [prescriptions, total] = await Promise.all([
        prisma.prescription.findMany({
          where,
          include: prescriptionInclude,
          orderBy: [{ prescribedOn: "desc" }, { id: "desc" }],
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.prescription.count({ where }),
      ]);
      return res.status(200).json({
        success: true,
        data: {
          prescriptions: prescriptions.map(serializePrescription),
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        },
      });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/", async (req, res, next) => {
    const parsedBody = createPrescriptionSchema.safeParse(req.body);
    if (!parsedBody.success) return sendValidationError(res, parsedBody.error);
    const data = parsedBody.data;
    const expiresOn =
      data.expiresOn === undefined || data.expiresOn === null
        ? null
        : new Date(`${data.expiresOn}T00:00:00.000Z`);

    try {
      const prescription = await prisma.$transaction(async (tx) => {
        const related = await ensureCustomerAndMedicines(tx, data.customerId, data.items);
        if (related.error) {
          return { validationError: related.error };
        }
        return {
          record: await tx.prescription.create({
            data: {
              customerId: BigInt(data.customerId),
              referenceNumber: data.referenceNumber,
              prescribedOn: new Date(`${data.prescribedOn}T00:00:00.000Z`),
              expiresOn,
              prescriberName: data.prescriberName,
              prescriberRegistration: data.prescriberRegistration || null,
              status: "PENDING",
              createdByUserId: getActorId(req),
              items: {
                create: data.items.map(mapPrescriptionItem),
              },
            },
            include: prescriptionInclude,
          }),
        };
      });

      if (prescription.validationError) {
        return res.status(400).json({
          success: false,
          message: prescription.validationError,
        });
      }
      return res.status(201).json({
        success: true,
        message: "Prescription created successfully.",
        data: serializePrescription(prescription.record),
      });
    } catch (error) {
      return mapPrescriptionDatabaseError(error, next);
    }
  });

  router.get("/:prescriptionId", async (req, res, next) => {
    const prescriptionId = parseId(req.params.prescriptionId);
    if (prescriptionId === null) {
      return res.status(400).json({
        success: false,
        message: "Prescription ID must be a positive integer.",
      });
    }
    try {
      const prescription = await prisma.prescription.findUnique({
        where: { id: prescriptionId },
        include: prescriptionInclude,
      });
      if (!prescription) return sendNotFound(res, "Prescription not found.");
      return res.status(200).json({
        success: true,
        data: serializePrescription(prescription),
      });
    } catch (error) {
      return next(error);
    }
  });

  router.patch("/:prescriptionId", async (req, res, next) => {
    const prescriptionId = parseId(req.params.prescriptionId);
    if (prescriptionId === null) {
      return res.status(400).json({
        success: false,
        message: "Prescription ID must be a positive integer.",
      });
    }
    const parsedBody = updatePrescriptionSchema.safeParse(req.body);
    if (!parsedBody.success) return sendValidationError(res, parsedBody.error);
    const data = parsedBody.data;

    try {
      const result = await prisma.$transaction(async (tx) => {
        const existing = await tx.prescription.findUnique({
          where: { id: prescriptionId },
          select: { id: true, customerId: true, status: true, prescribedOn: true },
        });
        if (!existing) return { notFound: true };
        if (existing.status !== "PENDING") return { conflict: true };

        const customerId = data.customerId || existing.customerId.toString();
        const itemsToValidate = data.items || [];
        if (data.customerId || data.items) {
          const related = await ensureCustomerAndMedicines(tx, customerId, itemsToValidate);
          if (related.error) return { validationError: related.error };
        }

        const prescribedOn = data.prescribedOn
          ? new Date(`${data.prescribedOn}T00:00:00.000Z`)
          : existing.prescribedOn;
        const expiresOn =
          data.expiresOn === undefined
            ? undefined
            : data.expiresOn === null
              ? null
              : new Date(`${data.expiresOn}T00:00:00.000Z`);
        if (expiresOn && expiresOn < prescribedOn) {
          return {
            validationError: "Expiry date cannot be before the prescription date.",
          };
        }

        const updateData = {
          ...(data.referenceNumber
            ? { referenceNumber: data.referenceNumber }
            : {}),
          ...(data.customerId ? { customerId: BigInt(data.customerId) } : {}),
          ...(data.prescribedOn ? { prescribedOn } : {}),
          ...(expiresOn !== undefined ? { expiresOn } : {}),
          ...(data.prescriberName !== undefined
            ? { prescriberName: data.prescriberName }
            : {}),
          ...(data.prescriberRegistration !== undefined
            ? { prescriberRegistration: data.prescriberRegistration || null }
            : {}),
          ...(data.items
            ? {
                items: {
                  deleteMany: {},
                  create: data.items.map(mapPrescriptionItem),
                },
              }
            : {}),
        };

        return {
          record: await tx.prescription.update({
            where: { id: prescriptionId, status: "PENDING" },
            data: updateData,
            include: prescriptionInclude,
          }),
        };
      });

      if (result.notFound) return sendNotFound(res, "Prescription not found.");
      if (result.conflict) {
        return sendConflict(res, "Only pending prescriptions can be updated.");
      }
      if (result.validationError) {
        return res.status(400).json({
          success: false,
          message: result.validationError,
        });
      }
      return res.status(200).json({
        success: true,
        message: "Prescription updated successfully.",
        data: serializePrescription(result.record),
      });
    } catch (error) {
      return mapPrescriptionDatabaseError(error, next);
    }
  });

  router.patch("/:prescriptionId/review", async (req, res, next) => {
    const prescriptionId = parseId(req.params.prescriptionId);
    if (prescriptionId === null) {
      return res.status(400).json({
        success: false,
        message: "Prescription ID must be a positive integer.",
      });
    }
    const parsedBody = reviewPrescriptionSchema.safeParse(req.body);
    if (!parsedBody.success) return sendValidationError(res, parsedBody.error);

    try {
      const result = await prisma.$transaction(async (tx) => {
        const update = await tx.prescription.updateMany({
          where: { id: prescriptionId, status: "PENDING" },
          data: {
            status: parsedBody.data.status,
            reviewedByUserId: getActorId(req),
            reviewedAt: new Date(),
            verificationNotes: parsedBody.data.verificationNotes || null,
          },
        });
        if (update.count === 0) {
          const existing = await tx.prescription.findUnique({
            where: { id: prescriptionId },
            select: { id: true },
          });
          return existing ? { conflict: true } : { notFound: true };
        }
        return {
          record: await tx.prescription.findUnique({
            where: { id: prescriptionId },
            include: prescriptionInclude,
          }),
        };
      });
      if (result.notFound) return sendNotFound(res, "Prescription not found.");
      if (result.conflict) {
        return sendConflict(res, "Only pending prescriptions can be reviewed.");
      }
      return res.status(200).json({
        success: true,
        message: `Prescription ${parsedBody.data.status.toLowerCase()} successfully.`,
        data: serializePrescription(result.record),
      });
    } catch (error) {
      return next(error);
    }
  });

  router.post(
    "/:prescriptionId/documents",
    uploadErrorMiddleware,
    async (req, res, next) => {
      const prescriptionId = parseId(req.params.prescriptionId);
      if (prescriptionId === null) {
        return res.status(400).json({
          success: false,
          message: "Prescription ID must be a positive integer.",
        });
      }
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Attach one prescription document in the document field.",
        });
      }
      const fileValidation = validatePrescriptionDocument(req.file);
      if (!fileValidation.valid) {
        return res.status(400).json({
          success: false,
          message: fileValidation.message,
        });
      }
      const originalFilename = req.file.originalname
        .replaceAll("\\", "/")
        .split("/")
        .pop()
        .replace(/[\u0000-\u001f\u007f]/g, "")
        .slice(0, 255);
      if (!originalFilename) {
        return res.status(400).json({
          success: false,
          message: "The uploaded document must have a valid filename.",
        });
      }

      let storageKey;
      try {
        const existing = await prisma.prescription.findUnique({
          where: { id: prescriptionId },
          select: { id: true, status: true },
        });
        if (!existing) return sendNotFound(res, "Prescription not found.");
        if (existing.status !== "PENDING") {
          return sendConflict(res, "Documents can only be added to pending prescriptions.");
        }

        storageKey = await documentStorage.savePrescriptionDocument({
          buffer: req.file.buffer,
          originalFilename,
          contentType: req.file.mimetype,
        });
        const document = await prisma.prescriptionDocument.create({
          data: {
            prescriptionId,
            storageKey,
            originalFilename,
            contentType: req.file.mimetype,
            uploadedByUserId: getActorId(req),
          },
        });
        return res.status(201).json({
          success: true,
          message: "Prescription document uploaded successfully.",
          data: serializeDocument(document),
        });
      } catch (error) {
        if (storageKey) {
          try {
            await documentStorage.removePrescriptionDocument(storageKey);
          } catch (cleanupError) {
            return next(
              Object.assign(
                new Error("The document record failed and its stored file could not be removed."),
                { cause: cleanupError }
              )
            );
          }
        }
        return next(error);
      }
    }
  );

  return router;
}
