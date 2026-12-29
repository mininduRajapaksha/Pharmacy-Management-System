import bcrypt from "bcryptjs";

import {
  refreshTokenExpiresDaysConfig,
} from "../config/authConfig.js";
import {
  generateAccessToken,
} from "../utils/jwt.js";
import {
  generateRefreshToken,
  hashToken,
} from "../utils/token.js";

export class AuthServiceError extends Error {
  constructor(message, statusCode = 401) {
    super(message);
    this.name = "AuthServiceError";
    this.statusCode = statusCode;
  }
}

const serializeUser = (user) => {
  const roles = user.userRoles.map(({ role }) => ({
    code: role.code,
    name: role.name,
  }));
  const roleCode = (
    roles.find(({ code }) => code.toLowerCase().includes("admin")) ||
    roles.find(({ code }) => code.toLowerCase().includes("manager")) ||
    roles[0]
  )?.code.toLowerCase() || "staff";
  const role = roleCode.includes("admin")
    ? "admin"
    : roleCode.includes("manager")
      ? "manager"
      : roleCode;

  return {
    id: String(user.id),
    name: user.displayName,
    email: user.email,
    username: user.username,
    role,
    roles,
  };
};

const sessionExpiry = (now) => {
  const expiresAt = new Date(now);
  expiresAt.setUTCDate(expiresAt.getUTCDate() + refreshTokenExpiresDaysConfig);
  return expiresAt;
};

export const createAuthService = (
  repository,
  dependencies = {}
) => {
  const comparePassword = dependencies.comparePassword || bcrypt.compare;
  const issueAccessToken =
    dependencies.generateAccessToken || generateAccessToken;
  const issueRefreshToken =
    dependencies.generateRefreshToken || generateRefreshToken;
  const digestToken = dependencies.hashToken || hashToken;
  const clock = dependencies.clock || (() => new Date());

  const issueSession = async (user, rememberMe) => {
    const now = clock();
    const refreshToken = issueRefreshToken();
    await repository.createSession({
      userId: user.id,
      refreshTokenHash: digestToken(refreshToken),
      expiresAt: sessionExpiry(now),
      rememberMe,
    });

    return {
      user: serializeUser(user),
      accessToken: issueAccessToken(user.id),
      refreshToken,
      rememberMe,
    };
  };

  return {
    async login({ identifier, password, rememberMe = false }) {
      const user = await repository.findUserByIdentifier(identifier);
      const validPassword =
        user && await comparePassword(password, user.passwordHash);
      if (!validPassword || !user.isActive) {
        throw new AuthServiceError("Invalid username/email or password");
      }

      await repository.updateLastLogin(user.id, clock());
      return issueSession(user, rememberMe);
    },

    async refresh(refreshToken) {
      if (!refreshToken) {
        throw new AuthServiceError("Authentication session has expired");
      }

      const oldHash = digestToken(refreshToken);
      const session = await repository.findSessionByTokenHash(oldHash);
      const now = clock();
      if (
        !session ||
        session.revokedAt ||
        session.expiresAt <= now ||
        !session.user.isActive
      ) {
        throw new AuthServiceError("Authentication session has expired");
      }

      const nextRefreshToken = issueRefreshToken();
      const rotation = await repository.rotateSession({
        id: session.id,
        previousHash: oldHash,
        refreshTokenHash: digestToken(nextRefreshToken),
        expiresAt: sessionExpiry(now),
        usedAt: now,
      });
      if (rotation.count !== 1) {
        throw new AuthServiceError("Authentication session has expired");
      }

      return {
        user: serializeUser(session.user),
        accessToken: issueAccessToken(session.user.id),
        refreshToken: nextRefreshToken,
        rememberMe: session.rememberMe,
      };
    },

    async logout(refreshToken) {
      if (refreshToken) {
        await repository.revokeSession(digestToken(refreshToken), clock());
      }
    },
  };
};

export default createAuthService;
