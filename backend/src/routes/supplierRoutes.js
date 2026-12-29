import { Router } from "express";

import {
  createSupplier,
  getSupplier,
  getSupplierPurchaseHistory,
  listSuppliers,
  setSupplierStatus,
  updateSupplier,
} from "../controllers/supplierController.js";
import authenticateMiddleware from "../middleware/authenticateMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";
import {
  createSupplierSchema,
  updateSupplierSchema,
} from "../validators/supplierValidator.js";

const router = Router();

router.use(authenticateMiddleware);
router.get("/", listSuppliers);
router.post("/", validateMiddleware(createSupplierSchema), createSupplier);
router.get("/:id/purchase-history", getSupplierPurchaseHistory);
router.patch("/:id/status", setSupplierStatus);
router.get("/:id", getSupplier);
router.put("/:id", validateMiddleware(updateSupplierSchema), updateSupplier);

export default router;