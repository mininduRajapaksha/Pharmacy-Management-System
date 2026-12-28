import prisma from "../config/database.js";
import { verifyAccessToken } from "../utils/jwt.js";

const authMiddleware = async (req, res, next) => {
  try {
    // 1. Get the Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please provide an access token.",
        errors: [],
      });
    }

    // 2. Extract the Bearer token
    const bearerMatch = authHeader.match(/^Bearer\s+(\S+)$/i);

    if (!bearerMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid authorization header format.",
        errors: [],
      });
    }

    const accessToken = bearerMatch[1];

    // 3. Verify JWT signature, expiration and token type
    const decoded = verifyAccessToken(accessToken);

    // 4. Validate the user ID before converting it to BigInt
    if (!/^\d+$/.test(decoded.sub)) {
      return res.status(401).json({
        success: false,
        message: "Invalid access token.",
        errors: [],
      });
    }

    const userId = BigInt(decoded.sub);

    // 5. Retrieve the user and their active roles
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        username: true,
        email: true,
        displayName: true,
        isActive: true,
        userRoles: {
          where: {
            role: {
              isActive: true,
            },
          },
          select: {
            role: {
              select: {
                code: true,
                name: true,
              },
            },
          },
        },
      },
    });

    // 6. Check whether the user exists
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired access token.",
        errors: [],
      });
    }

    // 7. Check whether the account is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive. Please contact the administrator.",
        errors: [],
      });
    }

    // 8. Attach authenticated user details to the request
    req.user = {
      id: user.id.toString(),
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      roles: user.userRoles.map((userRole) => ({
        code: userRole.role.code,
        name: userRole.role.name,
      })),
    };

    // 9. Continue to the next middleware or controller
    next();
  } catch (error) {
    // Invalid, expired or malformed JWT
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired access token.",
        errors: [],
      });
    }

    // Forward unexpected errors to the global error handler
    next(error);
  }
};

export default authMiddleware;
