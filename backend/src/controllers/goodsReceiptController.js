import goodsReceiptRepository from "../repositories/goodsReceiptRepository.js";
import { createGoodsReceiptService } from "../services/goodsReceiptService.js";
import {
  createGoodsReceiptSchema,
  goodsReceiptIdSchema,
  goodsReceiptListQuerySchema,
} from "../validators/receivingValidator.js";

const goodsReceiptService = createGoodsReceiptService(goodsReceiptRepository);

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
  const parsed = goodsReceiptIdSchema.safeParse(req.params.id);
  if (!parsed.success) {
    sendValidationFailure(res, parsed.error.issues);
    return null;
  }
  return parsed.data;
};

export const listGoodsReceipts = async (req, res) => {
  const parsed = goodsReceiptListQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await goodsReceiptService.list(parsed.data);
  return res.status(200).json({
    success: true,
    message: "Goods receipts retrieved successfully",
    data,
  });
};

export const getGoodsReceipt = async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const data = await goodsReceiptService.get(id);
  return res.status(200).json({
    success: true,
    message: "Goods receipt retrieved successfully",
    data,
  });
};

export const createGoodsReceipt = async (req, res) => {
  const parsed = createGoodsReceiptSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendValidationFailure(res, parsed.error.issues);
  }
  const data = await goodsReceiptService.create(parsed.data, req.user.id);
  return res.status(201).json({
    success: true,
    message: "Draft goods receipt created successfully",
    data,
  });
};

export const confirmGoodsReceipt = async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const data = await goodsReceiptService.confirm(id, req.user.id);
  return res.status(200).json({
    success: true,
    message: "Goods receipt confirmed and stock posted successfully",
    data,
  });
};

export const cancelGoodsReceipt = async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const data = await goodsReceiptService.cancel(id);
  return res.status(200).json({
    success: true,
    message: "Draft goods receipt cancelled successfully",
    data,
  });
};
