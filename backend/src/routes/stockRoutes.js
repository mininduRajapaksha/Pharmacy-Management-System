import { Router } from "express";

import {
  createStockAdjustment,
  getStockAdjustment,
  listStockMovements,
} from "../controllers/stockController.js";
import authenticateMiddleware from "../middleware/authenticateMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";
import { createStockAdjustmentSchema } from "../validators/stockValidator.js";

const router = Router();

router.use(authenticateMiddleware);
router.post(
  "/adjustments",
  validateMiddleware(createStockAdjustmentSchema),
  createStockAdjustment
);
router.get("/adjustments/:id", getStockAdjustment);
router.get("/movements", listStockMovements);

export default router;
