const refreshTokenExpiresDays = Number(
  process.env.REFRESH_TOKEN_EXPIRES_DAYS || 7
);

export const accessTokenExpiresIn =
  process.env.JWT_EXPIRES_IN || "15m";

export const refreshTokenExpiresDaysConfig =
  refreshTokenExpiresDays;

export const refreshCookieName =
  process.env.COOKIE_NAME || "medipharm_refresh_token";

const refreshCookieBaseOptions = {
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === "true",
  sameSite: process.env.COOKIE_SAME_SITE || "lax",
  path: "/api/v1/auth",
};

export const getRefreshCookieOptions = (rememberMe = false) => ({
  ...refreshCookieBaseOptions,
  // Omitting maxAge makes this a browser-session cookie.
  ...(rememberMe
    ? { maxAge: refreshTokenExpiresDays * 24 * 60 * 60 * 1000 }
    : {}),
});

export const clearRefreshCookieOptions = {
  ...refreshCookieBaseOptions,
};
