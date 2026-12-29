import inventoryAlertRepository from "../repositories/inventoryAlertRepository.js";
import { createInventoryAlertService } from "../services/inventoryAlertService.js";
import {
  inventoryAlertIdSchema,
  inventoryAlertListQuerySchema,
  medicineIdSchema,
  minimumStockLevelSchema,
  scanAlertsQuerySchema,
} from "../validators/inventoryAlertValidator.js";

const inventoryAlertService = createInventoryAlertService(
  inventoryAlertRepository
);

const sendValidationFailure = (res, issues) =>
  res.status(400).json({
    success: false,
    message: "Validation failed",
    errors: issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  });

const parseId = (schema, value, res) => {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    sendValidationFailure(res, parsed.error.issues);
    return null;
  }
  return parsed.data;
};

export const listInventoryAlerts = async (req, res) => {
  const parsed = inventoryAlertListQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await inventoryAlertService.list(parsed.data);
  return res.status(200).json({
    success: true,
    message: "Inventory alerts retrieved successfully",
    data,
  });
};

export const getInventoryAlert = async (req, res) => {
  const id = parseId(inventoryAlertIdSchema, req.params.id, res);
  if (id === null) return;
  const data = await inventoryAlertService.get(id);
  return res.status(200).json({
    success: true,
    message: "Inventory alert retrieved successfully",
    data,
  });
};

export const updateMinimumStockLevel = async (req, res) => {
  const medicineId = parseId(medicineIdSchema, req.params.medicineId, res);
  if (medicineId === null) return;
  const parsed = minimumStockLevelSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await inventoryAlertService.updateMinimumStockLevel(
    medicineId,
    parsed.data.minimumStockLevel
  );
  return res.status(200).json({
    success: true,
    message: "Minimum stock level updated successfully",
    data,
  });
};

export const scanInventoryAlerts = async (req, res) => {
  const parsed = scanAlertsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await inventoryAlertService.scan(parsed.data.expiryWithinDays);
  return res.status(200).json({
    success: true,
    message: "Inventory alert scan completed successfully",
    data,
  });
};

export const acknowledgeInventoryAlert = async (req, res) => {
  const id = parseId(inventoryAlertIdSchema, req.params.id, res);
  if (id === null) return;
  const data = await inventoryAlertService.acknowledge(id, req.user.id);
  return res.status(200).json({
    success: true,
    message: "Inventory alert acknowledged successfully",
    data,
  });
};

export const resolveInventoryAlert = async (req, res) => {
  const id = parseId(inventoryAlertIdSchema, req.params.id, res);
  if (id === null) return;
  const data = await inventoryAlertService.resolve(id);
  return res.status(200).json({
    success: true,
    message: "Inventory alert resolved successfully",
    data,
  });
};
