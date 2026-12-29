import jwt from "jsonwebtoken";
import { accessTokenExpiresIn } from "../config/authConfig.js";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is not configured in environment variables");
}

// Generate access token
export const generateAccessToken = (userId) => {
  return jwt.sign(
    {
      sub: String(userId),
      type: "access",
    },
    JWT_SECRET,
    {
      expiresIn: accessTokenExpiresIn,
    }
  );
};

// Verify access token
export const verifyAccessToken = (token) => {
  const decoded = jwt.verify(token, JWT_SECRET);

  if (
    typeof decoded === "string" ||
    decoded.type !== "access" ||
    typeof decoded.sub !== "string"
  ) {
    throw new Error("Invalid access token");
  }

  return decoded;
};