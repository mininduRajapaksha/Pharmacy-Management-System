import { Router } from "express";

import {
  acknowledgeInventoryAlert,
  getInventoryAlert,
  listInventoryAlerts,
  resolveInventoryAlert,
  scanInventoryAlerts,
  updateMinimumStockLevel,
} from "../controllers/inventoryAlertController.js";
import authenticateMiddleware from "../middleware/authenticateMiddleware.js";

const router = Router();

router.use(authenticateMiddleware);
router.get("/", listInventoryAlerts);
router.post("/scan", scanInventoryAlerts);
router.put("/medicines/:medicineId/minimum-stock", updateMinimumStockLevel);
router.post("/:id/acknowledge", acknowledgeInventoryAlert);
router.post("/:id/resolve", resolveInventoryAlert);
router.get("/:id", getInventoryAlert);

export default router;
