import prisma from "../config/database.js";

const authUserSelect = {
  id: true,
  username: true,
  email: true,
  passwordHash: true,
  displayName: true,
  isActive: true,
  userRoles: {
    where: { role: { isActive: true } },
    select: {
      role: {
        select: {
          code: true,
          name: true,
        },
      },
    },
  },
};

export const createAuthRepository = (database = prisma) => ({
  findUserByIdentifier(identifier) {
    return database.user.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
      },
      select: authUserSelect,
    });
  },

  updateLastLogin(userId, loggedInAt) {
    return database.user.update({
      where: { id: userId },
      data: { lastLoginAt: loggedInAt },
    });
  },

  createSession({ userId, refreshTokenHash, expiresAt, rememberMe }) {
    return database.userSession.create({
      data: { userId, refreshTokenHash, expiresAt, rememberMe },
      select: { id: true },
    });
  },

  findSessionByTokenHash(refreshTokenHash) {
    return database.userSession.findUnique({
      where: { refreshTokenHash },
      select: {
        id: true,
        refreshTokenHash: true,
        expiresAt: true,
        revokedAt: true,
        rememberMe: true,
        user: { select: authUserSelect },
      },
    });
  },

  rotateSession({ id, previousHash, refreshTokenHash, expiresAt, usedAt }) {
    return database.userSession.updateMany({
      where: {
        id,
        refreshTokenHash: previousHash,
        revokedAt: null,
        expiresAt: { gt: usedAt },
      },
      data: {
        refreshTokenHash,
        expiresAt,
        lastUsedAt: usedAt,
      },
    });
  },

  revokeSession(refreshTokenHash, revokedAt) {
    return database.userSession.updateMany({
      where: { refreshTokenHash, revokedAt: null },
      data: { revokedAt },
    });
  },
});

export default createAuthRepository();
