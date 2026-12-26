import express from "express";

import { loginController } from "../controllers/authController.js";

import loginRateLimiter from "../middleware/loginRateLimiter.js";
import validateMiddleware from "../middleware/validateMiddleware.js";

import { loginSchema } from "../validators/authValidator.js";

const router = express.Router();

// POST /api/v1/auth/login
router.post(
  "/login",
  loginRateLimiter,
  validateMiddleware(loginSchema),
  loginController
);

export default router;