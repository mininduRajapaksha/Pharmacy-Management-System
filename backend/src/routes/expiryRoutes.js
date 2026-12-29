import { Router } from "express";

import {
  listApproachingExpiry,
  listExpiredBatches,
  listRemovedBatches,
  removeExpiredBatch,
} from "../controllers/expiryController.js";
import authenticateMiddleware from "../middleware/authenticateMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";
import { removeExpiredBatchSchema } from "../validators/expiryValidator.js";

const router = Router();

router.use(authenticateMiddleware);
router.get("/approaching", listApproachingExpiry);
router.get("/expired", listExpiredBatches);
router.get("/removed", listRemovedBatches);
router.post("/:id/remove", validateMiddleware(removeExpiredBatchSchema), removeExpiredBatch);

export default router;
