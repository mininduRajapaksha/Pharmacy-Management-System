import { Router } from "express";

import {
  createBatch,
  getBatch,
  listBatches,
  updateBatch,
} from "../controllers/batchController.js";
import authenticateMiddleware from "../middleware/authenticateMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";
import {
  createBatchSchema,
  updateBatchSchema,
} from "../validators/batchValidator.js";

const router = Router();

router.use(authenticateMiddleware);
router.get("/", listBatches);
router.post("/", validateMiddleware(createBatchSchema), createBatch);
router.get("/:id", getBatch);
router.put("/:id", validateMiddleware(updateBatchSchema), updateBatch);

export default router;
