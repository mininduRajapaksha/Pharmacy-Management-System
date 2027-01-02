import {
  loginUser,
  refreshUserSession,
  logoutUser,
  changeUserPassword,
  changeUsername
} from "../services/authService.js";

import {
  refreshCookieName,
  getRefreshCookieOptions,
  clearRefreshCookieOptions,
} from "../config/authConfig.js";

// --------------------------------------------------
// Login
// --------------------------------------------------

export const loginController = async (req, res, next) => {
  try {
    const { identifier, password, rememberMe } = req.body;

    // Authenticate user
    const result = await loginUser({
      identifier,
      password,
    });

    // Set refresh token as HttpOnly cookie
    res.cookie(
      refreshCookieName,
      result.refreshToken,
      getRefreshCookieOptions(rememberMe)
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
    const rememberMe = req.body?.rememberMe === true;

    const result = await refreshUserSession(refreshToken);

    // Replace the old refresh cookie with the new one
    res.cookie(
      refreshCookieName,
      result.refreshToken,
      getRefreshCookieOptions(rememberMe)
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

// --------------------------------------------------
// Logout
// --------------------------------------------------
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

// --------------------------------------------------
// Change Password
// --------------------------------------------------

export const changePasswordController = async (req, res, next) => {
  try {
    // The user ID comes from the verified access token middleware
    const userId = req.user.id;

    const {
      currentPassword,
      newPassword,
    } = req.body;

    await changeUserPassword({
      userId,
      currentPassword,
      newPassword,
    });

    return res.status(200).json({
      success: true,
      message: "Password changed successfully.",
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Change Username
// --------------------------------------------------

export const changeUsernameController = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { newUsername } = req.body;

    const user = await changeUsername({
      userId,
      newUsername,
    });

    return res.status(200).json({
      success: true,
      message: "Name updated successfully.",
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
};
