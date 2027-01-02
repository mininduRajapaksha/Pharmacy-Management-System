import { Router } from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/authorizeRoles.js";

import {
  createUserController,
  listUsersController,
  getUserByIdController,
  updateUserController,
  deactivateUserController,
  activateUserController,
  assignUserRolesController,
  getActiveRolesController,
  getUserStatisticsController,
  deleteUserController,
} from "../controllers/userController.js";

const router = Router();

// All User Management routes require authentication and ADMIN role.
router.use(authMiddleware, authorizeRoles("ADMIN"));

// --------------------------------------------------
// User Management Routes
// --------------------------------------------------

// Get available active roles
router.get("/roles", getActiveRolesController);

// Admin-only aggregate, independent of user-list pagination and filters.
router.get("/statistics", getUserStatisticsController);

// Create a new user
router.post("/", createUserController);

// List users
router.get("/", listUsersController);

// Get a user by ID
router.get("/:id", getUserByIdController);

// Update user details
router.put("/:id", updateUserController);

// Deactivate a user
router.patch("/:id/deactivate", deactivateUserController);

//Activate a inactive user
router.patch("/:id/activate", activateUserController);

// Replace user roles
router.put("/:id/roles", assignUserRolesController);

// Permanently delete an account only when no protected records reference it.
router.delete("/:id", deleteUserController);

export default router;
