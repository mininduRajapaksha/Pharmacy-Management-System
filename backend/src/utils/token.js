import crypto from "node:crypto";

// Generate a secure refresh token
export const generateRefreshToken = () => {
  return crypto.randomBytes(64).toString("hex");
};

// Hash refresh token using SHA-256
export const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};