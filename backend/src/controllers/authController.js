import authService from "../services/authService.js";
import {
  clearRefreshCookieOptions,
  refreshCookieName,
  refreshCookieOptions,
} from "../config/authConfig.js";

const cookieOptions = (rememberMe) => ({
  ...refreshCookieOptions,
  ...(rememberMe ? {} : { maxAge: undefined }),
});

export const login = async (req, res) => {
  const session = await authService.login(req.body);
  res.cookie(
    refreshCookieName,
    session.refreshToken,
    cookieOptions(session.rememberMe)
  );
  return res.status(200).json({
    success: true,
    message: "Signed in successfully",
    data: {
      user: session.user,
      accessToken: session.accessToken,
    },
  });
};

export const refresh = async (req, res) => {
  try {
    const session = await authService.refresh(req.cookies[refreshCookieName]);
    res.cookie(
      refreshCookieName,
      session.refreshToken,
      cookieOptions(session.rememberMe)
    );
    return res.status(200).json({
      success: true,
      message: "Session refreshed successfully",
      data: {
        user: session.user,
        accessToken: session.accessToken,
      },
    });
  } catch (error) {
    res.clearCookie(refreshCookieName, clearRefreshCookieOptions);
    throw error;
  }
};

export const logout = async (req, res) => {
  await authService.logout(req.cookies[refreshCookieName]);
  res.clearCookie(refreshCookieName, clearRefreshCookieOptions);
  return res.status(200).json({
    success: true,
    message: "Signed out successfully",
  });
};
