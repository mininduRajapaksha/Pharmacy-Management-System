import inventoryRepository from "../repositories/inventoryRepository.js";
import { createInventoryService } from "../services/inventoryService.js";
import {
  inventoryBatchQuerySchema,
  inventoryIdSchema,
  inventoryQuerySchema,
} from "../validators/inventoryValidator.js";

const inventoryService = createInventoryService(inventoryRepository);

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
  const result = inventoryIdSchema.safeParse(req.params.id);
  if (!result.success) {
    sendValidationFailure(res, result.error.issues);
    return null;
  }
  return result.data;
};

export const listMedicineInventory = async (req, res) => {
  const parsed = inventoryQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await inventoryService.listMedicines(parsed.data);
  return res.status(200).json({
    success: true,
    message: "Medicine inventory retrieved successfully",
    data,
  });
};

export const getMedicineInventory = async (req, res) => {
  const id = parseId(req, res);
  if (id === null) {
    return;
  }
  const medicine = await inventoryService.getMedicineInventory(id);
  return res.status(200).json({
    success: true,
    message: "Medicine inventory retrieved successfully",
    data: medicine,
  });
};

export const listBatchInventory = async (req, res) => {
  const parsed = inventoryBatchQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await inventoryService.listBatches(parsed.data);
  return res.status(200).json({
    success: true,
    message: "Batch inventory retrieved successfully",
    data,
  });
};

export const getBatchInventory = async (req, res) => {
  const id = parseId(req, res);
  if (id === null) {
    return;
  }
  const batch = await inventoryService.getBatchInventory(id);
  return res.status(200).json({
    success: true,
    message: "Batch inventory retrieved successfully",
    data: batch,
  });
};
