import jwt from "jsonwebtoken";
import { accessTokenExpiresIn } from "../config/authConfig.js";

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured in environment variables");
  }
  return secret;
};

// Generate access token
export const generateAccessToken = (userId) => {
  return jwt.sign(
    {
      sub: String(userId),
      type: "access",
    },
    getJwtSecret(),
    {
      expiresIn: accessTokenExpiresIn,
    }
  );
};

// Verify access token
export const verifyAccessToken = (token) => {
  const decoded = jwt.verify(token, getJwtSecret());

  if (
    typeof decoded === "string" ||
    decoded.type !== "access" ||
    typeof decoded.sub !== "string"
  ) {
    throw new Error("Invalid access token");
  }

  return decoded;
};