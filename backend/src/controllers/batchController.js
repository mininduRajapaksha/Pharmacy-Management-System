import batchRepository from "../repositories/batchRepository.js";
import { createBatchService } from "../services/batchService.js";
import {
  batchIdSchema,
  listBatchesQuerySchema,
} from "../validators/batchValidator.js";

const batchService = createBatchService(batchRepository);

const formatValidationErrors = (issues) =>
  issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));

const sendValidationFailure = (res, issues) =>
  res.status(400).json({
    success: false,
    message: "Validation failed",
    errors: formatValidationErrors(issues),
  });

const parseBatchId = (req, res) => {
  const result = batchIdSchema.safeParse(req.params.id);
  if (!result.success) {
    sendValidationFailure(res, result.error.issues);
    return null;
  }

  return result.data;
};

export const listBatches = async (req, res) => {
  const queryResult = listBatchesQuerySchema.safeParse(req.query);
  if (!queryResult.success) {
    return sendValidationFailure(res, queryResult.error.issues);
  }

  const data = await batchService.listBatches(queryResult.data);
  return res.status(200).json({
    success: true,
    message: "Batches retrieved successfully",
    data,
  });
};

export const getBatch = async (req, res) => {
  const id = parseBatchId(req, res);
  if (id === null) {
    return;
  }

  const batch = await batchService.getBatch(id);
  return res.status(200).json({
    success: true,
    message: "Batch retrieved successfully",
    data: batch,
  });
};

export const createBatch = async (req, res) => {
  const batch = await batchService.createBatch(req.body, req.user.id);
  return res.status(201).json({
    success: true,
    message: "Batch registered successfully",
    data: batch,
  });
};

export const updateBatch = async (req, res) => {
  const id = parseBatchId(req, res);
  if (id === null) {
    return;
  }

  const batch = await batchService.updateBatch(id, req.body, req.user.id);
  return res.status(200).json({
    success: true,
    message: "Batch updated successfully",
    data: batch,
  });
};
