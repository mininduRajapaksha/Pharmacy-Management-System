import express from "express";

import {
  loginController,
  refreshController,
  logoutController,
  getMeController,
  changePasswordController,
  changeUsernameController
} from "../controllers/authController.js";

import loginRateLimiter from "../middleware/loginRateLimiter.js";
import validateMiddleware from "../middleware/validateMiddleware.js";
import authMiddleware from "../middleware/authMiddleware.js";

import { loginSchema,
  changePasswordSchema,
  changeUsernameSchema
} from "../validators/authValidator.js";

const router = express.Router();

//Login
// POST /api/v1/auth/login
router.post(
  "/login",
  loginRateLimiter,
  validateMiddleware(loginSchema),
  loginController
);

// Refresh access token
router.post("/refresh", refreshController);

// Logout
router.post("/logout", logoutController);

//login user profile
router.get("/me", authMiddleware, getMeController);

// Change password
router.put(
  "/change-password",
  authMiddleware,
  validateMiddleware(changePasswordSchema),
  changePasswordController
);

// Change username
router.put(
  "/change-username",
  authMiddleware,
  validateMiddleware(changeUsernameSchema),
  changeUsernameController
);

export default router;