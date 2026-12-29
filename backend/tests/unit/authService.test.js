import assert from "node:assert/strict";
import test from "node:test";

import { createAuthService } from "../../src/services/authService.js";

const user = {
  id: 12n,
  email: "admin@example.test",
  username: "admin",
  displayName: "Pharmacy Admin",
  passwordHash: "hashed-password",
  isActive: true,
  userRoles: [
    { role: { code: "MANAGER", name: "Manager" } },
    { role: { code: "ADMIN", name: "Administrator" } },
  ],
};

const dependencies = {
  comparePassword: async (password, hash) =>
    password === "correct" && hash === "hashed-password",
  generateAccessToken: (id) => `access-${id}`,
  generateRefreshToken: () => "new-refresh-token",
  hashToken: (token) => `hash-${token}`,
  clock: () => new Date("2026-12-29T00:00:00.000Z"),
};

test("login rejects invalid credentials and inactive users uniformly", async () => {
  const service = createAuthService(
    { findUserByIdentifier: async () => user },
    dependencies
  );

  await assert.rejects(
    service.login({ identifier: "admin", password: "wrong" }),
    { statusCode: 401, message: "Invalid username/email or password" }
  );

  await assert.rejects(
    createAuthService(
      {
        findUserByIdentifier: async () => ({ ...user, isActive: false }),
      },
      dependencies
    ).login({ identifier: "admin", password: "correct" }),
    { statusCode: 401, message: "Invalid username/email or password" }
  );
});

test("login stores a hashed refresh session and returns a normalized role", async () => {
  let session;
  const service = createAuthService(
    {
      findUserByIdentifier: async () => user,
      updateLastLogin: async () => {},
      createSession: async (input) => {
        session = input;
      },
    },
    dependencies
  );

  const result = await service.login({
    identifier: "admin",
    password: "correct",
    rememberMe: true,
  });

  assert.equal(session.userId, user.id);
  assert.equal(session.refreshTokenHash, "hash-new-refresh-token");
  assert.equal(session.rememberMe, true);
  assert.equal(result.accessToken, "access-12");
  assert.equal(result.user.role, "admin");
});

test("refresh rotates the stored token only once and rejects revoked sessions", async () => {
  const session = {
    id: 2n,
    refreshTokenHash: "hash-old-token",
    expiresAt: new Date("2027-01-01T00:00:00.000Z"),
    revokedAt: null,
    rememberMe: false,
    user,
  };
  let rotation;
  const service = createAuthService(
    {
      findSessionByTokenHash: async () => session,
      rotateSession: async (input) => {
        rotation = input;
        return { count: 1 };
      },
    },
    {
      ...dependencies,
      generateRefreshToken: () => "rotated-token",
    }
  );

  const result = await service.refresh("old-token");
  assert.equal(rotation.previousHash, "hash-old-token");
  assert.equal(rotation.refreshTokenHash, "hash-rotated-token");
  assert.equal(result.refreshToken, "rotated-token");
  assert.equal(result.user.role, "admin");

  const revoked = createAuthService(
    {
      findSessionByTokenHash: async () => ({ ...session, revokedAt: new Date() }),
    },
    dependencies
  );
  await assert.rejects(revoked.refresh("old-token"), { statusCode: 401 });
});
