import supplierRepository from "../repositories/supplierRepository.js";
import { createSupplierService } from "../services/supplierService.js";
import {
  supplierHistoryQuerySchema,
  supplierIdSchema,
  supplierListQuerySchema,
  supplierStatusSchema,
} from "../validators/supplierValidator.js";

const supplierService = createSupplierService(supplierRepository);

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
  const parsed = supplierIdSchema.safeParse(req.params.id);
  if (!parsed.success) {
    sendValidationFailure(res, parsed.error.issues);
    return null;
  }
  return parsed.data;
};

export const listSuppliers = async (req, res) => {
  const parsed = supplierListQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await supplierService.list(parsed.data);
  return res.status(200).json({
    success: true,
    message: "Suppliers retrieved successfully",
    data,
  });
};

export const getSupplier = async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const data = await supplierService.get(id);
  return res.status(200).json({
    success: true,
    message: "Supplier retrieved successfully",
    data,
  });
};

export const createSupplier = async (req, res) => {
  const data = await supplierService.create(req.body);
  return res.status(201).json({
    success: true,
    message: "Supplier registered successfully",
    data,
  });
};

export const updateSupplier = async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const data = await supplierService.update(id, req.body);
  return res.status(200).json({
    success: true,
    message: "Supplier updated successfully",
    data,
  });
};

export const setSupplierStatus = async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const parsed = supplierStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await supplierService.setStatus(id, parsed.data.status);
  return res.status(200).json({
    success: true,
    message: "Supplier status updated successfully",
    data,
  });
};

export const getSupplierPurchaseHistory = async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const parsed = supplierHistoryQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await supplierService.purchaseHistory(id, parsed.data);
  return res.status(200).json({
    success: true,
    message: "Supplier purchase history retrieved successfully",
    data,
  });
};