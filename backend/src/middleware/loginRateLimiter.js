import { rateLimit } from "express-rate-limit";

const loginRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 8,

  skipSuccessfulRequests: true,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (req, res) => {
    return res.status(429).json({
      success: false,
      message: "Too many unsuccessful login attempts. Please try again after 15 minutes.",
      errors: [],
    });
  },
});

export default loginRateLimiter;