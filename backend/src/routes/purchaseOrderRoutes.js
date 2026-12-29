import { Router } from "express";

import {
  approvePurchaseOrder,
  cancelPurchaseOrder,
  createPurchaseOrder,
  getPurchaseOrder,
  listPurchaseOrders,
  submitPurchaseOrder,
  updatePurchaseOrder,
} from "../controllers/purchaseOrderController.js";
import authenticateMiddleware from "../middleware/authenticateMiddleware.js";

const router = Router();

router.use(authenticateMiddleware);
router.get("/", listPurchaseOrders);
router.post("/", createPurchaseOrder);
router.post("/:id/submit", submitPurchaseOrder);
router.post("/:id/approve", approvePurchaseOrder);
router.post("/:id/cancel", cancelPurchaseOrder);
router.get("/:id", getPurchaseOrder);
router.put("/:id", updatePurchaseOrder);

export default router;
