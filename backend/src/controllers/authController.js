import {
  loginUser,
  refreshUserSession,
  logoutUser,
} from "../services/authService.js";

import {
  refreshCookieName,
  refreshCookieOptions,
  clearRefreshCookieOptions,
} from "../config/authConfig.js";

// Login controller
export const loginController = async (req, res, next) => {
  try {
    const { identifier, password } = req.body;

    // Authenticate user
    const result = await loginUser({
      identifier,
      password,
    });

    // Set refresh token as HttpOnly cookie
    res.cookie(
      refreshCookieName,
      result.refreshToken,
      refreshCookieOptions
    );

    // Return access token and user details
    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const refreshController = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.[refreshCookieName];

    const result = await refreshUserSession(refreshToken);

    // Replace the old refresh cookie with the new one
    res.cookie(
      refreshCookieName,
      result.refreshToken,
      refreshCookieOptions
    );

    return res.status(200).json({
      success: true,
      message: "Access token refreshed successfully.",
      data: {
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    // Clear invalid or expired refresh cookies
    if (error.statusCode === 401 || error.statusCode === 403) {
      res.clearCookie(
        refreshCookieName,
        clearRefreshCookieOptions
      );
    }

    next(error);
  }
};

export const logoutController = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.[refreshCookieName];

    await logoutUser(refreshToken);

    // Clear the browser's refresh token cookie
    res.clearCookie(
      refreshCookieName,
      clearRefreshCookieOptions
    );

    return res.status(200).json({
      success: true,
      message: "Logout successful.",
      data: {},
    });
  } catch (error) {
    next(error);
  }
};


export const getMeController = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: "User profile retrieved successfully.",
    data: {
      user: req.user,
    },
  });
};
