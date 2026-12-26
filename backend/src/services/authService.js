import bcrypt from "bcryptjs";

import prisma from "../config/database.js";

import { generateAccessToken } from "../utils/jwt.js";
import {
  generateRefreshToken,
  hashToken,
} from "../utils/token.js";

import { refreshTokenExpiresDaysConfig } from "../config/authConfig.js";

// Reusable authentication error
const createAuthError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;

  return error;
};

// Login service
export const loginUser = async ({ identifier, password }) => {
  // 1. Find user using username or email
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { username: identifier },
        { email: identifier },
      ],
    },
    include: {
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

  // 2. Check whether the user exists
  if (!user) {
    throw createAuthError("Invalid username/email or password", 401);
  }

  // 3. Verify password
  const isPasswordValid = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!isPasswordValid) {
    throw createAuthError("Invalid username/email or password", 401);
  }

  // 4. Check account status
  if (!user.isActive) {
    throw createAuthError("Your account is inactive. Please contact the administrator.", 403);
  }

  // 5. Extract active roles
  const roles = user.userRoles.map((userRole) => ({
    code: userRole.role.code,
    name: userRole.role.name,
  }));

  // 6. Prevent login without an active role
  if (roles.length === 0) {
    throw createAuthError(
      "No active role is assigned to your account. Please contact the administrator.",
      403
    );
  }

  // 7. Generate access and refresh tokens
  const accessToken = generateAccessToken(user.id);

  const refreshToken = generateRefreshToken();

  // Store only the SHA-256 hash of the refresh token
  const refreshTokenHash = hashToken(refreshToken);

  // 8. Calculate refresh token expiry
  const now = new Date();

  const refreshTokenExpiresAt = new Date(
    now.getTime() +
      refreshTokenExpiresDaysConfig * 24 * 60 * 60 * 1000
  );

  // 9. Create session and update last login in one transaction
  await prisma.$transaction([
    prisma.userSession.create({
      data: {
        userId: user.id,
        refreshTokenHash,
        expiresAt: refreshTokenExpiresAt,
      },
    }),

    prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        lastLoginAt: now,
      },
    }),
  ]);

  // 10. Return authentication information
  return {
    accessToken,
    refreshToken,

    user: {
      id: user.id.toString(),
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      roles,
    },
  };
};