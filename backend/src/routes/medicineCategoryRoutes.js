import { Router } from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/authorizeRoles.js";
import validateMiddleware from "../middleware/validateMiddleware.js";

import {
  createMedicineCategorySchema,
  updateMedicineCategorySchema,
  listMedicineCategoriesQuerySchema,
  medicineCategoryIdParamSchema,
} from "../validators/medicineCategoryValidator.js";

import {
  createCategoryController,
  getAllCategoriesController,
  getCategoryByIdController,
  updateCategoryController,
  deactivateCategoryController,
  activateCategoryController,
  getCategoryMedicinesController,
  listCategoryMedicinesQuerySchema,
} from "../controllers/medicineCategoryController.js";

const router = Router();

// --------------------------------------------------
// Authentication required for all category routes
// --------------------------------------------------
router.use(authMiddleware);

// --------------------------------------------------
// View Medicine Categories
// ADMIN, MANAGER, INVENTORY_STAFF, PHARMACIST
// --------------------------------------------------
router.get(
  "/",
  authorizeRoles(
    "ADMIN",
    "MANAGER",
    "INVENTORY_STAFF",
    "PHARMACIST"
  ),
  validateMiddleware(listMedicineCategoriesQuerySchema, "query"),
  getAllCategoriesController
);

// --------------------------------------------------
// Get Medicine Category by ID
// ADMIN, MANAGER, INVENTORY_STAFF, PHARMACIST
// --------------------------------------------------
router.get(
  "/:id",
  authorizeRoles(
    "ADMIN",
    "MANAGER",
    "INVENTORY_STAFF",
    "PHARMACIST"
  ),
  validateMiddleware(medicineCategoryIdParamSchema, "params"),
  getCategoryByIdController
);

// --------------------------------------------------
// Create Medicine Category
// ADMIN, MANAGER, INVENTORY_STAFF
// --------------------------------------------------
router.post(
  "/",
  authorizeRoles("ADMIN", "MANAGER", "INVENTORY_STAFF"),
  validateMiddleware(createMedicineCategorySchema),
  createCategoryController
);

// --------------------------------------------------
// Update Medicine Category
// ADMIN, MANAGER, INVENTORY_STAFF
// --------------------------------------------------
router.put(
  "/:id",
  authorizeRoles("ADMIN", "MANAGER", "INVENTORY_STAFF"),
  validateMiddleware(medicineCategoryIdParamSchema, "params"),
  validateMiddleware(updateMedicineCategorySchema),
  updateCategoryController
);

// --------------------------------------------------
// Deactivate Medicine Category
// ADMIN, MANAGER, INVENTORY_STAFF
// --------------------------------------------------
router.patch(
  "/:id/deactivate",
  authorizeRoles("ADMIN", "MANAGER", "INVENTORY_STAFF"),
  validateMiddleware(medicineCategoryIdParamSchema, "params"),
  deactivateCategoryController
);

// --------------------------------------------------
// Activate Medicine Category
// ADMIN, MANAGER, INVENTORY_STAFF
// --------------------------------------------------
router.patch(
  "/:id/activate",
  authorizeRoles("ADMIN", "MANAGER", "INVENTORY_STAFF"),
  validateMiddleware(medicineCategoryIdParamSchema, "params"),
  activateCategoryController
);

// Get medicines assigned to a specific category
router.get(
  "/:id/medicines",
  authorizeRoles("ADMIN", "MANAGER", "INVENTORY_STAFF", "PHARMACIST"),
  validateMiddleware(medicineCategoryIdParamSchema, "params"),
  validateMiddleware(listCategoryMedicinesQuerySchema, "query"),
  getCategoryMedicinesController
);

export default router;
