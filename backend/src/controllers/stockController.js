import stockRepository from "../repositories/stockRepository.js";
import stockService from "../services/stockService.js";
import { createStockQueryService } from "../services/stockQueryService.js";
import {
  stockAdjustmentIdSchema,
  stockMovementsQuerySchema,
} from "../validators/stockValidator.js";

const stockQueryService = createStockQueryService(stockRepository);

const sendValidationFailure = (res, issues) =>
  res.status(400).json({
    success: false,
    message: "Validation failed",
    errors: issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  });

export const createStockAdjustment = async (req, res) => {
  const adjustment = await stockService.createManualAdjustment({
    ...req.body,
    actorUserId: req.user.id,
  });
  return res.status(201).json({
    success: true,
    message: "Stock adjustment approved and recorded",
    data: {
      id: String(adjustment.id),
      status: "APPROVED",
      reason: req.body.reason,
    },
  });
};

export const listStockMovements = async (req, res) => {
  const parsed = stockMovementsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await stockQueryService.listMovements(parsed.data);
  return res.status(200).json({
    success: true,
    message: "Stock movement history retrieved successfully",
    data,
  });
};

export const getStockAdjustment = async (req, res) => {
  const parsed = stockAdjustmentIdSchema.safeParse(req.params.id);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await stockQueryService.getAdjustment(parsed.data);
  return res.status(200).json({
    success: true,
    message: "Stock adjustment retrieved successfully",
    data,
  });
};
