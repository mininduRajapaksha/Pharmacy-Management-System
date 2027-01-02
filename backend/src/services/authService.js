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
// --------------------------------------------------
// Login service
// --------------------------------------------------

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

  // The database session has a seven-day maximum lifetime. Remember Me only
  // controls whether the browser persists the cookie for that full lifetime.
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

export const refreshUserSession = async (refreshToken) => {
  if (!refreshToken) {
    throw createAuthError("Refresh token is required.", 401);
  }

  const oldTokenHash = hashToken(refreshToken);
  const now = new Date();

  // 1. Find a valid, non-revoked refresh-token session
  const session = await prisma.userSession.findFirst({
    where: {
      refreshTokenHash: oldTokenHash,
      revokedAt: null,
      expiresAt: {
        gt: now,
      },
    },
    include: {
      user: {
        select: {
          id: true,
          isActive: true,
        },
      },
    },
  });

  if (!session) {
    throw createAuthError("Invalid or expired refresh token.", 401);
  }

  // 2. Check whether the account is still active
  if (!session.user.isActive) {
    await prisma.userSession.updateMany({
      where: {
        id: session.id,
        refreshTokenHash: oldTokenHash,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
      },
    });

    throw createAuthError(
      "Your account is inactive. Please contact the administrator.",
      403
    );
  }

  // 3. Generate a new refresh token
  const newRefreshToken = generateRefreshToken();
  const newTokenHash = hashToken(newRefreshToken);

  const newExpiresAt = new Date(
    now.getTime() +
      refreshTokenExpiresDaysConfig * 24 * 60 * 60 * 1000
  );

  // 4. Atomically replace the old token
  // This prevents two simultaneous requests from reusing the same token.
  const updatedSession = await prisma.userSession.updateMany({
    where: {
      id: session.id,
      refreshTokenHash: oldTokenHash,
      revokedAt: null,
      expiresAt: {
        gt: now,
      },
    },
    data: {
      refreshTokenHash: newTokenHash,
      expiresAt: newExpiresAt,
      lastUsedAt: now,
    },
  });

  if (updatedSession.count !== 1) {
    throw createAuthError(
      "Refresh token is invalid or has already been used.",
      401
    );
  }

  // 5. Generate a new access token
  const accessToken = generateAccessToken(session.user.id);

  return {
    accessToken,
    refreshToken: newRefreshToken,
  };
};

// --------------------------------------------------
//Logout user
// --------------------------------------------------

export const logoutUser = async (refreshToken) => {
  if (!refreshToken) {
    return;
  }

  const tokenHash = hashToken(refreshToken);

  await prisma.userSession.updateMany({
    where: {
      refreshTokenHash: tokenHash,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
};

// --------------------------------------------------
//change password
// --------------------------------------------------

export const changeUserPassword = async ({
  userId,
  currentPassword,
  newPassword,
}) => {
  // 1. Retrieve the user's current password hash
  const user = await prisma.user.findUnique({
    where: {
      id: BigInt(userId),
    },
    select: {
      id: true,
      passwordHash: true,
      isActive: true,
    },
  });

  if (!user) {
    throw createAuthError("User account not found.", 404);
  }

  if (!user.isActive) {
    throw createAuthError(
      "Your account is inactive. Please contact the administrator.",
      403
    );
  }

  // 2. Verify the current password
  const isPasswordValid = await bcrypt.compare(
    currentPassword,
    user.passwordHash
  );

  if (!isPasswordValid) {
    throw createAuthError("Current password is incorrect.", 400);
  }

  // 3. Hash the new password
  const newPasswordHash = await bcrypt.hash(newPassword, 12);

  const now = new Date();

  // 4. Update password and revoke all existing refresh sessions
  await prisma.$transaction([
    prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        passwordHash: newPasswordHash,
        passwordChangedAt: now,
      },
    }),

    prisma.userSession.updateMany({
      where: {
        userId: user.id,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
      },
    }),
  ]);

  return true;
};

// --------------------------------------------------
// Change Display Name
// --------------------------------------------------

export const changeUsername = async ({ userId, newUsername }) => {
  const user = await prisma.user.update({
    where: {
      id: BigInt(userId),
    },
    data: {
      displayName: newUsername,
    },
    select: {
      id: true,
      email: true,
      displayName: true,
      isActive: true,
    },
  });

  return {
    ...user,
    id: user.id.toString(),
  };
};
