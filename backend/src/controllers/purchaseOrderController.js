import purchaseOrderRepository from "../repositories/purchaseOrderRepository.js";
import { createPurchaseOrderService } from "../services/purchaseOrderService.js";
import {
  createPurchaseOrderSchema,
  purchaseOrderActionSchema,
  purchaseOrderIdSchema,
  purchaseOrderListQuerySchema,
  updatePurchaseOrderSchema,
} from "../validators/purchaseOrderValidator.js";

const purchaseOrderService = createPurchaseOrderService(purchaseOrderRepository);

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
  const parsed = purchaseOrderIdSchema.safeParse(req.params.id);
  if (!parsed.success) {
    sendValidationFailure(res, parsed.error.issues);
    return null;
  }
  return parsed.data;
};

export const listPurchaseOrders = async (req, res) => {
  const parsed = purchaseOrderListQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await purchaseOrderService.list(parsed.data);
  return res.status(200).json({
    success: true,
    message: "Purchase orders retrieved successfully",
    data,
  });
};

export const getPurchaseOrder = async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const data = await purchaseOrderService.get(id);
  return res.status(200).json({
    success: true,
    message: "Purchase order retrieved successfully",
    data,
  });
};

export const createPurchaseOrder = async (req, res) => {
  const parsed = createPurchaseOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await purchaseOrderService.create(parsed.data, req.user.id);
  return res.status(201).json({
    success: true,
    message: "Draft purchase order created successfully",
    data,
  });
};

export const updatePurchaseOrder = async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const parsed = updatePurchaseOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await purchaseOrderService.update(id, parsed.data);
  return res.status(200).json({
    success: true,
    message: "Draft purchase order updated successfully",
    data,
  });
};

const transitionPurchaseOrder = (action) => async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const parsed = purchaseOrderActionSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await purchaseOrderService.transition(
    id,
    action,
    req.user.id,
    parsed.data.note
  );
  return res.status(200).json({
    success: true,
    message: `Purchase order ${action} completed successfully`,
    data,
  });
};

export const submitPurchaseOrder = transitionPurchaseOrder("submit");
export const approvePurchaseOrder = transitionPurchaseOrder("approve");
export const cancelPurchaseOrder = transitionPurchaseOrder("cancel");
