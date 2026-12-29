import jwt from "jsonwebtoken";

import prisma from "../config/database.js";
import { verifyAccessToken } from "../utils/jwt.js";

const unauthorized = (res) =>
  res.status(401).json({
    success: false,
    message: "Authentication required",
  });

const authenticateMiddleware = async (req, res, next) => {
  const authorization = req.get("authorization");
  const match = authorization?.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return unauthorized(res);
  }

  let payload;
  try {
    payload = verifyAccessToken(match[1]);
  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error.message === "Invalid access token"
    ) {
      return unauthorized(res);
    }
    return next(error);
  }

  if (!/^[1-9]\d*$/.test(payload.sub)) {
    return unauthorized(res);
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: BigInt(payload.sub) },
      select: {
        id: true,
        displayName: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      return unauthorized(res);
    }

    req.user = {
      id: user.id,
      displayName: user.displayName,
    };
    return next();
  } catch (error) {
    return next(error);
  }
};

export default authenticateMiddleware;