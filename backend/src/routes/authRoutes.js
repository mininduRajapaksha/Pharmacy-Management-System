import { Router } from "express";
import rateLimit from "express-rate-limit";

import { login, logout, refresh } from "../controllers/authController.js";
import validateMiddleware from "../middleware/validateMiddleware.js";
import { loginSchema } from "../validators/authValidator.js";

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/login", loginLimiter, validateMiddleware(loginSchema), login);
router.post("/refresh", refresh);
router.post("/logout", logout);

export default router;
