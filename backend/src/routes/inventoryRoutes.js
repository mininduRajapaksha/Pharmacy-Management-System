import { Router } from "express";

import {
  getBatchInventory,
  getMedicineInventory,
  listBatchInventory,
  listMedicineInventory,
} from "../controllers/inventoryController.js";
import authenticateMiddleware from "../middleware/authenticateMiddleware.js";

const router = Router();

router.use(authenticateMiddleware);
router.get("/", listMedicineInventory);
router.get("/medicines/:id", getMedicineInventory);
router.get("/batches", listBatchInventory);
router.get("/batches/:id", getBatchInventory);

export default router;
