import expiryRepository from "../repositories/expiryRepository.js";
import { createExpiryService } from "../services/expiryService.js";
import {
  approachingExpiryQuerySchema,
  expiryBatchIdSchema,
  expiryRecordsQuerySchema,
} from "../validators/expiryValidator.js";

const expiryService = createExpiryService(expiryRepository);

const sendValidationFailure = (res, issues) =>
  res.status(400).json({
    success: false,
    message: "Validation failed",
    errors: issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  });

const parseId = (req, res) => {
  const result = expiryBatchIdSchema.safeParse(req.params.id);
  if (!result.success) {
    sendValidationFailure(res, result.error.issues);
    return null;
  }
  return result.data;
};

export const listApproachingExpiry = async (req, res) => {
  const parsed = approachingExpiryQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await expiryService.listApproaching(parsed.data);
  return res.status(200).json({
    success: true,
    message: "Approaching-expiry batches retrieved successfully",
    data,
  });
};

export const listExpiredBatches = async (req, res) => {
  const parsed = expiryRecordsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await expiryService.listExpired(parsed.data);
  return res.status(200).json({
    success: true,
    message: "Expired batches retrieved successfully",
    data,
  });
};

export const listRemovedBatches = async (req, res) => {
  const parsed = expiryRecordsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await expiryService.listRemoved(parsed.data);
  return res.status(200).json({
    success: true,
    message: "Removed batch records retrieved successfully",
    data,
  });
};

export const removeExpiredBatch = async (req, res) => {
  const id = parseId(req, res);
  if (id === null) {
    return;
  }
  const batch = await expiryService.removeExpiredBatch(
    id,
    req.body.reason,
    req.user.id
  );
  return res.status(200).json({
    success: true,
    message: "Expired batch removed from active inventory",
    data: batch,
  });
};
