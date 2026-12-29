import { Router } from "express";

import {
  cancelGoodsReceipt,
  confirmGoodsReceipt,
  createGoodsReceipt,
  getGoodsReceipt,
  listGoodsReceipts,
} from "../controllers/goodsReceiptController.js";
import authenticateMiddleware from "../middleware/authenticateMiddleware.js";

const router = Router();

router.use(authenticateMiddleware);
router.get("/", listGoodsReceipts);
router.post("/", createGoodsReceipt);
router.post("/:id/confirm", confirmGoodsReceipt);
router.post("/:id/cancel", cancelGoodsReceipt);
router.get("/:id", getGoodsReceipt);

export default router;
